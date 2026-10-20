package routes

import (
	"context"
	"math"
	"strconv"
	"strings"
	"time"
)

// BRouter messages describe consecutive incoming way groups and their endpoints.
// Match endpoints to the returned shape; never infer a surface from road class.
func brouterSurfaces(points []Point, messages [][]string) *SurfaceReport {
	if len(points) < 2 || len(messages) < 2 || len(messages) > 10001 {
		return nil
	}
	columns := map[string]int{}
	for i, name := range messages[0] {
		columns[name] = i
	}
	for _, name := range []string{"Longitude", "Latitude", "WayTags"} {
		if _, ok := columns[name]; !ok {
			return nil
		}
	}
	indices := make(map[string][]int, len(points))
	for i, p := range points {
		key := surfacePointKey(p)
		indices[key] = append(indices[key], i)
	}
	kinds := make([]string, len(points)-1)
	for i := range kinds {
		kinds[i] = "unknown"
	}
	cursor := 0
	for _, row := range messages[1:] {
		get := func(name string) string {
			index := columns[name]
			if index >= len(row) {
				return ""
			}
			return row[index]
		}
		lng, e1 := strconv.ParseFloat(get("Longitude"), 64)
		lat, e2 := strconv.ParseFloat(get("Latitude"), 64)
		if e1 != nil || e2 != nil {
			break
		}
		p := Point{Longitude: lng / 1e6, Latitude: lat / 1e6}
		end := -1
		for _, index := range indices[surfacePointKey(p)] {
			if index > cursor {
				end = index
				break
			}
		}
		if end < 0 { // Rounding/corrected final nodes can differ by a few metres.
			best := 3.0
			for i := cursor + 1; i < min(len(points), cursor+513); i++ {
				if d := HaversineMeters(points[i], p); d < best {
					best = d
					end = i
				}
			}
		}
		if end < 0 {
			break
		} // Remaining coverage is explicitly unknown.
		kind := osmSurfaceKind(get("WayTags"))
		for i := cursor; i < end; i++ {
			kinds[i] = kind
		}
		cursor = end
	}
	report := surfaceReportFromKinds(points, kinds, "brouter-osm")
	if !validSurfaceReport(&report) {
		return nil
	}
	return &report
}

func osmSurfaceKind(tags string) string {
	surface := ""
	for _, tag := range strings.Fields(tags) {
		if key, value, ok := strings.Cut(tag, "="); ok && key == "surface" {
			surface = value
			break
		}
	}
	switch surface {
	case "asphalt", "concrete", "concrete:lanes", "concrete:plates", "paved":
		return "paved"
	case "paving_stones", "sett", "cobblestone", "unhewn_cobblestone":
		return "rough"
	case "gravel", "fine_gravel", "pebblestone":
		return "gravel"
	case "compacted":
		return "compacted"
	case "ground", "dirt", "earth", "mud", "grass", "sand", "clay", "woodchips":
		return "dirt"
	case "unpaved":
		return "unpaved"
	default:
		return "unknown"
	}
}
func surfacePointKey(p Point) string {
	return strconv.FormatInt(int64(math.Round(p.Longitude*1e6)), 10) + "," + strconv.FormatInt(int64(math.Round(p.Latitude*1e6)), 10)
}
func surfaceEdgeKey(a, b Point) string { return surfacePointKey(a) + ":" + surfacePointKey(b) }
func surfaceReportFromKinds(points []Point, kinds []string, provider string) SurfaceReport {
	r := SurfaceReport{Provider: provider, GeometryHash: geometryHash(points), CheckedAt: time.Now().UTC(), Totals: map[string]float64{}, Segments: []SurfaceSegment{}}
	for i, kind := range kinds {
		meters := HaversineMeters(points[i], points[i+1])
		if meters <= 0 {
			continue
		}
		r.TotalM += meters
		r.Totals[kind] += meters
		coordinate := []float64{points[i+1].Longitude, points[i+1].Latitude}
		last := len(r.Segments) - 1
		if last >= 0 && r.Segments[last].Kind == kind {
			r.Segments[last].Geometry = append(r.Segments[last].Geometry, coordinate)
			r.Segments[last].LengthM += meters
		} else {
			r.Segments = append(r.Segments, SurfaceSegment{Kind: kind, LengthM: meters, Geometry: [][]float64{{points[i].Longitude, points[i].Latitude}, coordinate}})
		}
	}
	return r
}

// Reuse tags already returned during routing before making any new request.
func (analyzer *SurfaceAnalyzer) analyzeBRouter(ctx context.Context, points []Point) (SurfaceReport, error) {
	edges := map[string]string{}
	analyzer.mu.Lock()
	for _, entry := range analyzer.cache {
		if time.Now().After(entry.expires) {
			continue
		}
		for _, s := range entry.report.Segments {
			for i := 1; i < len(s.Geometry); i++ {
				a, b := s.Geometry[i-1], s.Geometry[i]
				p, q := Point{Longitude: a[0], Latitude: a[1]}, Point{Longitude: b[0], Latitude: b[1]}
				// Partial checks also contain unknown edges. Map iteration order
				// must not let those erase explicit tags from routing responses.
				for _, key := range []string{surfaceEdgeKey(p, q), surfaceEdgeKey(q, p)} {
					if previous, exists := edges[key]; !exists || previous == "unknown" || s.Kind != "unknown" {
						edges[key] = s.Kind
					}
				}
			}
		}
	}
	analyzer.mu.Unlock()
	kinds := make([]string, len(points)-1)
	complete := true
	for i := range kinds {
		kind, ok := edges[surfaceEdgeKey(points[i], points[i+1])]
		if !ok {
			complete = false
			kind = "unknown"
		}
		kinds[i] = kind
	}
	if complete {
		return surfaceReportFromKinds(points, kinds, "brouter-osm"), nil
	}
	// Imported/other-provider paths use at most one bounded matching request. It
	// must not change the saved geometry. Only very close, aligned edges count.
	stops := make([]Point, 0, 50)
	for i := 0; i < min(50, len(points)); i++ {
		stops = append(stops, points[i*(len(points)-1)/(min(50, len(points))-1)])
	}
	candidate, err := analyzer.brouter.Snap(ctx, stops, "gravel")
	if err != nil {
		return SurfaceReport{}, err
	}
	if candidate.Surface == nil {
		return SurfaceReport{}, ErrNoRoute
	}
	type edge struct {
		a, b Point
		kind string
	}
	grid := map[[2]int][]edge{}
	cell := func(p Point) [2]int {
		return [2]int{int(math.Floor(p.Longitude * 1000)), int(math.Floor(p.Latitude * 1000))}
	}
	for _, s := range candidate.Surface.Segments {
		for i := 1; i < len(s.Geometry); i++ {
			a, b := s.Geometry[i-1], s.Geometry[i]
			e := edge{Point{Longitude: a[0], Latitude: a[1]}, Point{Longitude: b[0], Latitude: b[1]}, s.Kind}
			lo, hi := cell(e.a), cell(e.b)
			x0, x1 := min(lo[0], hi[0]), max(lo[0], hi[0])
			y0, y1 := min(lo[1], hi[1]), max(lo[1], hi[1])
			if x1-x0 > 8 || y1-y0 > 8 {
				continue
			}
			for x := x0; x <= x1; x++ {
				for y := y0; y <= y1; y++ {
					key := [2]int{x, y}
					grid[key] = append(grid[key], e)
				}
			}
		}
	}
	for i := range kinds {
		if _, ok := edges[surfaceEdgeKey(points[i], points[i+1])]; ok {
			continue
		}
		a, b := points[i], points[i+1]
		if HaversineMeters(a, b) > 300 || math.Abs(a.Longitude-b.Longitude) > 180 {
			continue
		}
		mid := Point{Longitude: (a.Longitude + b.Longitude) / 2, Latitude: (a.Latitude + b.Latitude) / 2}
		key := cell(mid)
		found := ""
		ambiguous := false
		// Every endpoint and the midpoint must lie within 3m of the same tagged edge.
		for x := key[0] - 1; x <= key[0]+1; x++ {
			for y := key[1] - 1; y <= key[1]+1; y++ {
				for _, e := range grid[[2]int{x, y}] {
					shape := []Point{e.a, e.b}
					if distanceToSurfaceShape(a, shape) > 3 || distanceToSurfaceShape(b, shape) > 3 || distanceToSurfaceShape(mid, shape) > 3 {
						continue
					}
					if found != "" && found != e.kind {
						ambiguous = true
					}
					found = e.kind
				}
			}
		}
		if !ambiguous && found != "" {
			kinds[i] = found
		}
	}
	return surfaceReportFromKinds(points, kinds, "brouter-osm"), nil
}

func NewBRouterSurfaceAnalyzer(router *BRouter) *SurfaceAnalyzer {
	analyzer := NewSurfaceAnalyzer("", nil)
	analyzer.brouter = router
	router.surfaceObserver = func(report SurfaceReport) { analyzer.rememberSurface(report) }
	return analyzer
}
func (analyzer *SurfaceAnalyzer) rememberSurface(report SurfaceReport) {
	if !validSurfaceReport(&report) {
		return
	}
	analyzer.mu.Lock()
	defer analyzer.mu.Unlock()
	if len(analyzer.cache) >= 32 {
		var oldest string
		var expiry time.Time
		for key, entry := range analyzer.cache {
			if oldest == "" || entry.expires.Before(expiry) {
				oldest = key
				expiry = entry.expires
			}
		}
		delete(analyzer.cache, oldest)
	}
	analyzer.cache[report.GeometryHash] = surfaceCacheEntry{report, time.Now().Add(24 * time.Hour)}
}
