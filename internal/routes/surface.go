package routes

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"strings"
	"sync"
	"time"
)

type SurfaceSegment struct {
	Kind     string      `json:"kind"`
	LengthM  float64     `json:"lengthMeters"`
	Geometry [][]float64 `json:"geometry"`
}
type SurfaceReport struct {
	Provider     string             `json:"provider"`
	GeometryHash string             `json:"geometryHash"`
	CheckedAt    time.Time          `json:"checkedAt"`
	TotalM       float64            `json:"totalMeters"`
	Totals       map[string]float64 `json:"totals"`
	Segments     []SurfaceSegment   `json:"segments"`
}
type surfaceCacheEntry struct {
	report  SurfaceReport
	expires time.Time
}
type SurfaceAnalyzer struct {
	brouter  *BRouter
	endpoint string
	client   *http.Client
	mu       sync.Mutex
	cache    map[string]surfaceCacheEntry
	slots    chan struct{}
}

func NewSurfaceAnalyzer(endpoint string, client *http.Client) *SurfaceAnalyzer {
	return &SurfaceAnalyzer{endpoint: strings.TrimRight(endpoint, "/"), client: client, cache: make(map[string]surfaceCacheEntry), slots: make(chan struct{}, 2)}
}
func geometryHash(points []Point) string {
	hash := sha256.New()
	for _, point := range points {
		fmt.Fprintf(hash, "%.6f,%.6f;", point.Longitude, point.Latitude)
	}
	return hex.EncodeToString(hash.Sum(nil))
}
func surfaceKind(value string) string {
	switch value {
	case "gravel":
		return "gravel"
	case "compacted":
		return "compacted"
	case "dirt", "path":
		return "dirt"
	case "paved", "paved_smooth":
		return "paved"
	case "paved_rough":
		return "rough"
	default:
		return "unknown"
	}
}
func (analyzer *SurfaceAnalyzer) Analyze(ctx context.Context, points []Point) (SurfaceReport, error) {
	if len(points) < 2 || len(points) > 20000 {
		return SurfaceReport{}, ErrInvalidInput
	}
	for _, point := range points {
		if !finiteCoordinate(point) {
			return SurfaceReport{}, ErrInvalidInput
		}
	}
	key := geometryHash(points)
	analyzer.mu.Lock()
	cached, ok := analyzer.cache[key]
	analyzer.mu.Unlock()
	if ok && time.Now().Before(cached.expires) {
		return cached.report, nil
	}
	select {
	case analyzer.slots <- struct{}{}:
		defer func() { <-analyzer.slots }()
	case <-ctx.Done():
		return SurfaceReport{}, ErrUnavailable
	default:
		return SurfaceReport{}, ErrUnavailable
	}
	var report SurfaceReport
	var err error
	if analyzer.brouter != nil {
		report, err = analyzer.analyzeBRouter(ctx, points)
	} else {
		report, err = analyzer.analyzeValhalla(ctx, points)
	}
	if err != nil {
		return SurfaceReport{}, err
	}
	if !validSurfaceReport(&report) {
		return SurfaceReport{}, ErrNoRoute
	}
	analyzer.rememberSurface(report)
	return report, nil
}
func (analyzer *SurfaceAnalyzer) analyzeValhalla(ctx context.Context, points []Point) (SurfaceReport, error) {
	key := geometryHash(points)
	// Preserve corners within approximately two metres; never send just the stops.
	shape := simplifySurfaceShape(points)
	if len(shape) > 2000 {
		return SurfaceReport{}, ErrInvalidInput
	}
	inputShape := make([]map[string]float64, len(shape))
	for index, point := range shape {
		inputShape[index] = map[string]float64{"lat": point.Latitude, "lon": point.Longitude}
	}
	body, _ := json.Marshal(map[string]any{"shape": inputShape, "costing": "bicycle", "shape_match": "walk_or_snap", "filters": map[string]any{"action": "include", "attributes": []string{"shape", "edge.surface", "edge.unpaved", "edge.length", "edge.begin_shape_index", "edge.end_shape_index"}}})
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, analyzer.endpoint+"/trace_attributes", bytes.NewReader(body))
	if err != nil {
		return SurfaceReport{}, ErrUnavailable
	}
	request.Header.Set("Content-Type", "application/json")
	response, err := analyzer.client.Do(request)
	if err != nil {
		return SurfaceReport{}, ErrUnavailable
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return SurfaceReport{}, ErrUnavailable
	}
	var payload struct {
		Shape string `json:"shape"`
		Edges []struct {
			Surface string  `json:"surface"`
			Length  float64 `json:"length"`
			Begin   int     `json:"begin_shape_index"`
			End     int     `json:"end_shape_index"`
		} `json:"edges"`
	}
	if json.NewDecoder(io.LimitReader(response.Body, 6<<20)).Decode(&payload) != nil || len(payload.Edges) > 10000 {
		return SurfaceReport{}, ErrUnavailable
	}
	matched, err := decodeSurfacePolyline(payload.Shape)
	if err != nil || len(matched) < 2 {
		return SurfaceReport{}, ErrNoRoute
	}
	// Reject a nearby parallel road or a detour instead of painting it as this route.
	for index := 0; index < len(matched); index += max(1, len(matched)/200) {
		if distanceToSurfaceShape(matched[index], shape) > 60 {
			return SurfaceReport{}, ErrNoRoute
		}
	}
	for index := 0; index < len(shape); index += max(1, len(shape)/200) {
		if distanceToSurfaceShape(shape[index], matched) > 60 {
			return SurfaceReport{}, ErrNoRoute
		}
	}
	originalDistance, _ := routeMetrics(points)
	matchedDistance, _ := routeMetrics(matched)
	if originalDistance < 1 || math.Abs(float64(matchedDistance-originalDistance)) > math.Max(100, float64(originalDistance)*0.12) {
		return SurfaceReport{}, ErrNoRoute
	}
	report := SurfaceReport{Provider: "valhalla", GeometryHash: key, CheckedAt: time.Now().UTC(), Totals: make(map[string]float64), Segments: make([]SurfaceSegment, 0)}
	for _, edge := range payload.Edges {
		if edge.Begin < 0 || edge.End <= edge.Begin || edge.End >= len(matched) || edge.Length < 0 || math.IsNaN(edge.Length) || math.IsInf(edge.Length, 0) {
			return SurfaceReport{}, ErrUnavailable
		}
		kind := surfaceKind(edge.Surface)
		coordinates := make([][]float64, 0, edge.End-edge.Begin+1)
		for _, point := range matched[edge.Begin : edge.End+1] {
			coordinates = append(coordinates, []float64{point.Longitude, point.Latitude})
		}
		meters := edge.Length * 1000
		report.TotalM += meters
		report.Totals[kind] += meters
		last := len(report.Segments) - 1
		if last >= 0 && report.Segments[last].Kind == kind && report.Segments[last].Geometry[len(report.Segments[last].Geometry)-1][0] == coordinates[0][0] && report.Segments[last].Geometry[len(report.Segments[last].Geometry)-1][1] == coordinates[0][1] {
			report.Segments[last].Geometry = append(report.Segments[last].Geometry, coordinates[1:]...)
			report.Segments[last].LengthM += meters
		} else {
			report.Segments = append(report.Segments, SurfaceSegment{kind, meters, coordinates})
		}
	}
	if report.TotalM <= 0 || !validSurfaceReport(&report) {
		return SurfaceReport{}, ErrNoRoute
	}
	return report, nil
}

func finiteCoordinate(point Point) bool {
	return !math.IsNaN(point.Latitude) && !math.IsNaN(point.Longitude) && !math.IsInf(point.Latitude, 0) && !math.IsInf(point.Longitude, 0) && math.Abs(point.Latitude) <= 90 && math.Abs(point.Longitude) <= 180
}
func distanceToSurfaceShape(point Point, shape []Point) float64 {
	best := math.Inf(1)
	scale := math.Cos(point.Latitude * math.Pi / 180)
	for index := 1; index < len(shape); index++ {
		a, b := shape[index-1], shape[index]
		dx, dy := (b.Longitude-a.Longitude)*scale, b.Latitude-a.Latitude
		x, y := (point.Longitude-a.Longitude)*scale, point.Latitude-a.Latitude
		t := 0.0
		if denominator := dx*dx + dy*dy; denominator > 0 {
			t = math.Max(0, math.Min(1, (x*dx+y*dy)/denominator))
		}
		best = math.Min(best, math.Hypot(x-t*dx, y-t*dy)*111195)
	}
	return best
}
func simplifySurfaceShape(points []Point) []Point {
	keep := make([]bool, len(points))
	keep[0], keep[len(points)-1] = true, true
	stack := [][2]int{{0, len(points) - 1}}
	operations := 0
	for len(stack) > 0 {
		pair := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		best, index := 2.0, -1
		for i := pair[0] + 1; i < pair[1]; i++ {
			operations++
			if operations > 2000000 {
				return points
			}
			if distance := distanceToSurfaceShape(points[i], []Point{points[pair[0]], points[pair[1]]}); distance > best {
				best, index = distance, i
			}
		}
		if index >= 0 {
			keep[index] = true
			stack = append(stack, [2]int{pair[0], index}, [2]int{index, pair[1]})
		}
	}
	result := make([]Point, 0)
	for index, point := range points {
		if keep[index] {
			result = append(result, point)
		}
	}
	return result
}
func decodeSurfacePolyline(value string) ([]Point, error) {
	points := make([]Point, 0)
	position, lat, lng := 0, int64(0), int64(0)
	read := func() (int64, bool) {
		var result int64
		for shift := uint(0); shift <= 30; shift += 5 {
			if position >= len(value) {
				return 0, false
			}
			b := int64(value[position]) - 63
			position++
			if b < 0 || b > 63 {
				return 0, false
			}
			result |= (b & 31) << shift
			if b < 32 {
				if result&1 != 0 {
					return ^(result >> 1), true
				}
				return result >> 1, true
			}
		}
		return 0, false
	}
	for position < len(value) {
		a, ok := read()
		if !ok {
			return nil, ErrUnavailable
		}
		b, ok := read()
		if !ok {
			return nil, ErrUnavailable
		}
		lat += a
		lng += b
		point := Point{Latitude: float64(lat) / 1e6, Longitude: float64(lng) / 1e6}
		if !finiteCoordinate(point) || len(points) >= 10000 {
			return nil, ErrUnavailable
		}
		points = append(points, point)
	}
	return points, nil
}
func validSurfaceReport(report *SurfaceReport) bool {
	if report == nil {
		return true
	}
	if (report.Provider != "valhalla" && report.Provider != "brouter-osm") || len(report.GeometryHash) != 64 || report.TotalM <= 0 || math.IsNaN(report.TotalM) || math.IsInf(report.TotalM, 0) || len(report.Segments) == 0 || len(report.Segments) > 1000 || len(report.Totals) > 7 {
		return false
	}
	if _, err := hex.DecodeString(report.GeometryHash); err != nil {
		return false
	}
	count := 0
	for kind, meters := range report.Totals {
		if !validSurfaceKind(kind) || meters < 0 || math.IsNaN(meters) || math.IsInf(meters, 0) {
			return false
		}
	}
	for _, segment := range report.Segments {
		if !validSurfaceKind(segment.Kind) || segment.LengthM < 0 || math.IsNaN(segment.LengthM) || math.IsInf(segment.LengthM, 0) || len(segment.Geometry) < 2 {
			return false
		}
		count += len(segment.Geometry)
		if count > 12000 {
			return false
		}
		for _, coordinate := range segment.Geometry {
			if len(coordinate) != 2 || !finiteCoordinate(Point{Longitude: coordinate[0], Latitude: coordinate[1]}) {
				return false
			}
		}
	}
	return true
}
func validSurfaceKind(kind string) bool {
	switch kind {
	case "paved", "rough", "gravel", "compacted", "dirt", "unpaved", "unknown":
		return true
	}
	return false
}

func normalizeDrawnAnnotations(raw json.RawMessage, points []Point) (json.RawMessage, error) {
	normalized, err := normalizeAnnotations(raw)
	if err != nil {
		return nil, err
	}
	var annotations RouteAnnotations
	if json.Unmarshal(normalized, &annotations) != nil {
		return nil, ErrInvalidInput
	}
	if annotations.Laps > 1 && (len(points) < 2 || len(points)*annotations.Laps > maxCircuitExportPoints || HaversineMeters(points[0], points[len(points)-1]) > 20) {
		return nil, ErrInvalidInput
	}
	if annotations.Surface != nil && annotations.Surface.GeometryHash != geometryHash(points) {
		annotations.Surface = nil
		return json.Marshal(annotations)
	}
	return normalized, nil
}
