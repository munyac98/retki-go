package routes

import (
	"context"
	"math"
	"sort"
	"time"
)

type PlanStop struct {
	Point    Point   `json:"point"`
	Label    string  `json:"label"`
	Kind     string  `json:"kind,omitempty"`
	Fraction float64 `json:"fraction"`
	AtKM     float64 `json:"atKm,omitempty"`
}
type PlanSource struct {
	Route SnappedRoute
	Name  string
}

func (p *RoundTripPlanner) constrain(ctx context.Context, base SnappedRoute, r PlanRequest) (SnappedRoute, []PlanStop, error) {
	if len(r.Stops) == 0 && len(r.Prefix) == 0 {
		return base, nil, nil
	}
	var waypoints []Point
	prefixDistance, _ := routeMetrics(r.Prefix)
	start := base.Points[0]
	if len(r.Prefix) > 0 {
		start = r.Prefix[len(r.Prefix)-1]
	}
	waypoints = append(waypoints, start)
	type anchor struct {
		required bool
		fraction float64
		point    Point
	}
	var anchors []anchor
	for i := 1; i < 12; i++ {
		fraction := float64(i) / 12
		if float64(base.DistanceM)*fraction > float64(prefixDistance)+100 {
			anchors = append(anchors, anchor{false, fraction, pointAlong(base.Points, fraction)})
		}
	}
	previousInsertion := float64(prefixDistance) / float64(base.DistanceM)
	for _, stop := range r.Stops {
		if stop.Fraction*float64(r.DistanceKM*1000) <= float64(prefixDistance) {
			if distanceToPath(r.Prefix, stop.Point) > 100 {
				return SnappedRoute{}, nil, ErrNoRoute
			}
			continue
		}
		insertion := nearbyInsertionFraction(base, stop, max(previousInsertion+.001, stop.Fraction-.2), min(.98, stop.Fraction+.2))
		previousInsertion = insertion
		// Replace nearby scaffolding anchors, so they cannot drag a detour back to
		// an arbitrary point immediately before/after a required stop.
		filtered := anchors[:0]
		for _, a := range anchors {
			if a.required || math.Abs(a.fraction-insertion) > .045 {
				filtered = append(filtered, a)
			}
		}
		anchors = filtered
		anchors = append(anchors, anchor{true, insertion, stop.Point})
	}
	sort.SliceStable(anchors, func(i, j int) bool { return anchors[i].fraction < anchors[j].fraction })
	for _, a := range anchors {
		waypoints = append(waypoints, a.point)
	}
	waypoints = append(waypoints, base.Points[0])
	routed, err := p.routeVia(ctx, waypoints, r)
	if err != nil {
		return SnappedRoute{}, nil, err
	}
	if len(r.Prefix) > 0 {
		if len(routed.Points) < 2 || HaversineMeters(start, routed.Points[0]) > 20 {
			return SnappedRoute{}, nil, ErrNoRoute
		}
		routed.Points = append(append([]Point{}, r.Prefix...), routed.Points[1:]...)
		routed.DistanceM, routed.ElevationGain = routeMetrics(routed.Points)
		routed.Surface = nil // Tail-only surface spans must never be applied to the full ride.
		for _, point := range r.Prefix {
			routed.ElevationAvailable = routed.ElevationAvailable && knownElevation(point)
		}
	}
	stops, ok := inspectPlanStops(routed, r.Stops)
	if !ok {
		return SnappedRoute{}, nil, ErrNoRoute
	}
	return routed, stops, nil
}
func pointAlong(points []Point, fraction float64) Point {
	total, _ := routeMetrics(points)
	target := float64(total) * fraction
	offset := 0.
	for i := 1; i < len(points); i++ {
		length := HaversineMeters(points[i-1], points[i])
		if offset+length >= target && length > 0 {
			return interpolatePoint(points[i-1], points[i], (target-offset)/length)
		}
		offset += length
	}
	return points[len(points)-1]
}
func interpolatePoint(a, b Point, t float64) Point {
	return Point{Longitude: math.Remainder(a.Longitude+math.Remainder(b.Longitude-a.Longitude, 360)*t, 360), Latitude: a.Latitude + (b.Latitude-a.Latitude)*t, Elevation: a.Elevation + (b.Elevation-a.Elevation)*t, hasElevation: knownElevation(a) && knownElevation(b)}
}

// Match against road segments, not just their vertices: a café can sit halfway
// along a long straight edge without a routing point directly outside it.
func nearestOnSegment(a, b, p Point) (float64, float64) {
	scale := math.Max(.000001, math.Cos(p.Latitude*math.Pi/180))
	x, y := math.Remainder(b.Longitude-a.Longitude, 360)*scale, b.Latitude-a.Latitude
	px, py := math.Remainder(p.Longitude-a.Longitude, 360)*scale, p.Latitude-a.Latitude
	fraction := 0.
	if length := x*x + y*y; length > 0 {
		fraction = max(0., min(1., (px*x+py*y)/length))
	}
	projected := interpolatePoint(a, b, fraction)
	return HaversineMeters(projected, p), fraction
}
func distanceToPath(points []Point, p Point) float64 {
	best := math.Inf(1)
	if len(points) == 1 {
		return HaversineMeters(points[0], p)
	}
	for i := 1; i < len(points); i++ {
		distance, _ := nearestOnSegment(points[i-1], points[i], p)
		best = min(best, distance)
	}
	return best
}
func inspectPlanStops(route SnappedRoute, stops []PlanStop, anyStage ...bool) ([]PlanStop, bool) {
	flexible := len(anyStage) > 0 && anyStage[0]
	result := make([]PlanStop, 0, len(stops))
	lastKM := -1.
	for _, stop := range stops {
		best, offset, at := math.Inf(1), 0., 0.
		for i := 1; i < len(route.Points); i++ {
			length := HaversineMeters(route.Points[i-1], route.Points[i])
			distance, fraction := nearestOnSegment(route.Points[i-1], route.Points[i], stop.Point)
			position := offset + length*fraction
			offset += length
			if position/1000 < lastKM || distance > 100 {
				continue
			}
			score := distance
			if !flexible {
				score += math.Abs(position/float64(route.DistanceM)-stop.Fraction) * 1000
			}
			if score < best {
				best = score
				at = position
			}
		}
		if math.IsInf(best, 1) || (!flexible && math.Abs(at/float64(route.DistanceM)-stop.Fraction) > .25) {
			return nil, false
		}
		stop.AtKM = at / 1000
		lastKM = stop.AtKM
		result = append(result, stop)
	}
	return result, true
}

// "On the return" is an ordered stage, not a demand to reach a park at exactly
// 75%. Put the stop near the existing path within that stage, avoiding a trip
// into town followed by an unnecessary trip back out to a scaffold waypoint.
func nearbyInsertionFraction(base SnappedRoute, stop PlanStop, minimum, maximum float64) float64 {
	if minimum > maximum {
		return stop.Fraction
	}
	best, result, offset := math.Inf(1), max(minimum, min(maximum, stop.Fraction)), 0.
	for i := 1; i < len(base.Points); i++ {
		length := HaversineMeters(base.Points[i-1], base.Points[i])
		distance, t := nearestOnSegment(base.Points[i-1], base.Points[i], stop.Point)
		fraction := (offset + length*t) / float64(base.DistanceM)
		offset += length
		if fraction < minimum || fraction > maximum {
			continue
		}
		score := distance + math.Abs(fraction-stop.Fraction)*50
		if score < best {
			best = score
			result = fraction
		}
	}
	return result
}

// Share profile enforcement, request limits and metrics across seeds, stops and detours.
func (p *RoundTripPlanner) routeVia(ctx context.Context, points []Point, r PlanRequest) (SnappedRoute, error) {
	started := time.Now()
	var route SnappedRoute
	var err error
	if engine, ok := p.engine.(interface {
		SnapPreferred(context.Context, []Point, string, string, bool) (SnappedRoute, error)
	}); ok {
		route, err = engine.SnapPreferred(ctx, points, r.RideType, r.Preference, r.QuietRoads)
	} else if engine, ok := p.engine.(interface {
		Snap(context.Context, []Point, string) (SnappedRoute, error)
	}); ok {
		route, err = engine.Snap(ctx, points, r.RideType)
	} else {
		return SnappedRoute{}, ErrUnsupported
	}
	if p.observe != nil {
		p.observe(ctx, "brouter-plan", r.RideType, len(points), time.Since(started), err)
	}
	return route, err
}

func distantPlanStop(r PlanRequest) bool {
	for _, stop := range r.Stops {
		if HaversineMeters(*r.Start, stop.Point) > r.DistanceKM*220 {
			return true
		}
	}
	return false
}

// Build a corridor loop through the actual destinations. Opposite sides of
// each leg provide different outbound/return roads without adding arbitrary
// local-loop anchors. Every candidate still passes distance, access, repetition
// and ordered-stop checks; these are search points, never claimed roads.
func stopLoopWaypoints(r PlanRequest, attempt int) []Point {
	required := []Point{*r.Start}
	for _, stop := range r.Stops {
		required = append(required, stop.Point)
	}
	required = append(required, *r.Start)
	if r.AllowRetracing && attempt == 0 {
		return required
	}
	minimum := 0.
	for i := 1; i < len(required); i++ {
		minimum += HaversineMeters(required[i-1], required[i])
	}
	ratio := max(1., r.DistanceKM*1000/1.25/max(minimum, 1))
	factors := []float64{.4, .8, 1.2, .8}
	sign := 1.
	if attempt == 3 {
		sign = -1
	}
	result := []Point{*r.Start}
	for i := 1; i < len(required); i++ {
		a, b := required[i-1], required[i]
		length := HaversineMeters(a, b)
		if length > 200 {
			middle := interpolatePoint(a, b, .5)
			scale := max(.01, math.Cos(middle.Latitude*math.Pi/180))
			x, y := math.Remainder(b.Longitude-a.Longitude, 360)*scale, b.Latitude-a.Latitude
			norm := math.Hypot(x, y)
			baseWidth := max(1500., min(15000., length*.5*math.Sqrt(ratio*ratio-1)))
			if r.DistanceKM == 0 {
				// Scale the corridor to the journey, instead of probing roads
				// just beside a long outbound leg and returning along it.
				baseWidth = max(200., min(8000., length*.1))
			}
			width := baseWidth * factors[attempt%4] * sign
			middle.Longitude = math.Remainder(middle.Longitude-y/norm*width/111195/scale, 360)
			middle.Latitude += x / norm * width / 111195
			if validPoint(middle) {
				result = append(result, middle)
			}
		}
		result = append(result, b)
	}
	return result
}
