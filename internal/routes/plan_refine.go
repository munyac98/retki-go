package routes

import (
	"context"
	"math"
	"time"
)

// A café detour changes only the necessary middle portion of a preview. Routing
// the whole loop again can cut corners and erase several kilometres elsewhere.
func (p *RoundTripPlanner) refineBase(ctx context.Context, base SnappedRoute, r PlanRequest) (SnappedRoute, []PlanStop, error) {
	for i, point := range r.Prefix {
		if i >= len(base.Points) {
			return SnappedRoute{}, nil, ErrNoRoute
		}
		// The selected kilometre can end between two geometry vertices.
		if i == len(r.Prefix)-1 && i > 0 {
			distance, _ := nearestOnSegment(base.Points[i-1], base.Points[i], point)
			if distance <= 1 {
				continue
			}
		}
		if HaversineMeters(point, base.Points[i]) > 1 {
			return SnappedRoute{}, nil, ErrNoRoute
		}
	}
	if stops, ok := inspectPlanStops(base, r.Stops); ok {
		return base, stops, nil
	}
	prefixMeters, _ := routeMetrics(r.Prefix)
	minimum, maximum := 1., 0.
	positions := make([]float64, len(r.Stops))
	for index, stop := range r.Stops {
		if matched, ok := inspectPlanStops(base, []PlanStop{stop}); ok {
			positions[index] = matched[0].AtKM * 1000 / float64(base.DistanceM)
			continue
		}
		if stop.Fraction*r.DistanceKM*1000 < float64(prefixMeters) && distanceToPath(r.Prefix, stop.Point) > 100 {
			return SnappedRoute{}, nil, ErrNoRoute
		}
		position := nearbyInsertionFraction(base, stop, max(float64(prefixMeters)/float64(base.DistanceM), stop.Fraction-.2), min(.98, stop.Fraction+.2))
		positions[index] = position
		minimum = min(minimum, max(float64(prefixMeters)/float64(base.DistanceM), position-.03))
		maximum = max(maximum, min(1., position+.03))
	}
	if minimum >= maximum {
		return SnappedRoute{}, nil, ErrNoRoute
	}
	before, rest := splitPlanPath(base.Points, minimum*float64(base.DistanceM))
	_, after := splitPlanPath(rest, (maximum-minimum)*float64(base.DistanceM))
	waypoints := []Point{before[len(before)-1]}
	for index, stop := range r.Stops {
		position := positions[index]
		if position >= minimum-.001 && position <= maximum+.001 {
			waypoints = append(waypoints, stop.Point)
		}
	}
	waypoints = append(waypoints, after[0])
	started := time.Now()
	var detour SnappedRoute
	var err error
	if engine, ok := p.engine.(interface {
		SnapPreferred(context.Context, []Point, string, string) (SnappedRoute, error)
	}); ok {
		detour, err = engine.SnapPreferred(ctx, waypoints, r.RideType, r.Preference)
	} else if engine, ok := p.engine.(interface {
		Snap(context.Context, []Point, string) (SnappedRoute, error)
	}); ok {
		detour, err = engine.Snap(ctx, waypoints, r.RideType)
	} else {
		return SnappedRoute{}, nil, ErrUnsupported
	}
	if p.observe != nil {
		p.observe(ctx, "brouter-plan", r.RideType, len(waypoints), time.Since(started), err)
	}
	if err != nil {
		return SnappedRoute{}, nil, err
	}
	if len(detour.Points) < 2 || HaversineMeters(detour.Points[0], waypoints[0]) > 20 || HaversineMeters(detour.Points[len(detour.Points)-1], waypoints[len(waypoints)-1]) > 20 {
		return SnappedRoute{}, nil, ErrNoRoute
	}
	points := append(append(append([]Point{}, before...), detour.Points[1:]...), after[1:]...)
	route := SnappedRoute{Points: points, ElevationAvailable: base.ElevationAvailable && detour.ElevationAvailable}
	route.DistanceM, route.ElevationGain = routeMetrics(points)
	stops, ok := inspectPlanStops(route, r.Stops)
	if !ok {
		return SnappedRoute{}, nil, ErrNoRoute
	}
	return route, stops, nil
}
func splitPlanPath(points []Point, meters float64) ([]Point, []Point) {
	if meters <= 0 {
		return append([]Point{}, points[:1]...), append([]Point{}, points...)
	}
	length := 0.
	left := []Point{points[0]}
	for i := 1; i < len(points); i++ {
		step := HaversineMeters(points[i-1], points[i])
		if length+step >= meters && step > 0 {
			t := max(0., min(1., (meters-length)/step))
			boundary := interpolatePoint(points[i-1], points[i], t)
			if HaversineMeters(left[len(left)-1], boundary) > .001 {
				left = append(left, boundary)
			}
			right := []Point{boundary}
			next := i
			if math.Abs(1-t) < .0000001 {
				next++
			}
			right = append(right, points[next:]...)
			return left, right
		}
		left = append(left, points[i])
		length += step
	}
	return left, append([]Point{}, points[len(points)-1:]...)
}
