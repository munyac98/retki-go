package routes

import (
	"context"
	"errors"
	"fmt"
	"math"
	"sort"
	"sync"
	"time"
)

type LoopEngine interface {
	RoundTrip(context.Context, Point, int, int, string) (SnappedRoute, error)
}
type PlanRequest struct {
	Start      *Point  `json:"start"`
	DistanceKM float64 `json:"distanceKm"`
	RideType   string  `json:"rideType"`
	Heading    int     `json:"heading"`
}
type PlannedRoute struct {
	SnappedRoute
	Waypoints        []Point `json:"waypoints"`
	DeviationPercent int     `json:"deviationPercent"`
}
type planCacheEntry struct {
	routes  []PlannedRoute
	expires time.Time
}
type RoundTripPlanner struct {
	engine  LoopEngine
	observe SnapObserver
	slots   chan struct{}
	mu      sync.Mutex
	cache   map[string]planCacheEntry
}

func NewRoundTripPlanner(engine LoopEngine, observe SnapObserver) *RoundTripPlanner {
	return &RoundTripPlanner{engine: engine, observe: observe, slots: make(chan struct{}, 1), cache: map[string]planCacheEntry{}}
}
func ValidPlanRequest(r PlanRequest) bool {
	return r.Start != nil && validPoint(*r.Start) && !math.IsNaN(r.DistanceKM) && r.DistanceKM >= 5 && r.DistanceKM <= 150 && (r.RideType == "road" || r.RideType == "gravel") && r.Heading >= 0 && r.Heading < 360
}

// Plan is deliberately bounded: one active planner, four upstream calls, two
// candidates, and a tiny expiring cache. It never reads or writes saved routes.
func (p *RoundTripPlanner) Plan(ctx context.Context, r PlanRequest) ([]PlannedRoute, error) {
	if p.engine == nil {
		return nil, ErrUnavailable
	}
	if !ValidPlanRequest(r) {
		return nil, ErrInvalidInput
	}
	key := fmt.Sprintf("%.6f:%.6f:%.1f:%s:%d", r.Start.Longitude, r.Start.Latitude, r.DistanceKM, r.RideType, r.Heading)
	p.mu.Lock()
	cached, ok := p.cache[key]
	p.mu.Unlock()
	if ok && time.Now().Before(cached.expires) {
		return cached.routes, nil
	}
	select {
	case p.slots <- struct{}{}:
		defer func() { <-p.slots }()
	default:
		return nil, ErrUnavailable
	}
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	target := r.DistanceKM * 1000
	radius := int(target / 8)
	var candidates []PlannedRoute
	unavailable := false
	bestHeading, bestRadius, bestDistance := r.Heading, radius, 0
	bestDeviation := math.Inf(1)
	for i := 0; i < 4; i++ {
		if ctx.Err() != nil {
			break
		}
		heading := (r.Heading + (i%3)*120) % 360
		if i == 3 && bestDistance > 0 {
			heading = bestHeading
			radius = int(float64(bestRadius) * target / float64(bestDistance))
		}
		searchRadius := max(100, min(radius, 50000))
		started := time.Now()
		route, err := p.engine.RoundTrip(ctx, *r.Start, searchRadius, heading, r.RideType)
		if p.observe != nil {
			p.observe(ctx, "brouter-plan", r.RideType, 1, time.Since(started), err)
		}
		if err != nil {
			unavailable = unavailable || !errors.Is(err, ErrNoRoute)
			continue
		}
		if !validPlannedLoop(route, *r.Start) {
			continue
		}
		// Road density changes the relation between search radius and ride length.
		// Adjust the next bounded attempt using the route actually returned.
		ratio := target / float64(route.DistanceM)
		radius = int(float64(radius) * max(.5, min(ratio, 1.8)))
		deviation := math.Abs(float64(route.DistanceM)-target) / target
		if repeatedRouteFraction(route.Points) > .35 {
			continue
		}
		if deviation < bestDeviation {
			bestDeviation = deviation
			bestHeading = heading
			bestRadius = searchRadius
			bestDistance = route.DistanceM
		}
		if deviation > .15 {
			continue
		}
		candidate := PlannedRoute{SnappedRoute: route, DeviationPercent: int(math.Round((float64(route.DistanceM) - target) / target * 100))}
		step := max(1, (len(route.Points)-1)/12)
		for j := 0; j < len(route.Points)-1; j += step {
			candidate.Waypoints = append(candidate.Waypoints, route.Points[j])
		}
		candidate.Waypoints = append(candidate.Waypoints, route.Points[len(route.Points)-1])
		candidates = append(candidates, candidate)
	}
	sort.SliceStable(candidates, func(i, j int) bool {
		score := func(c PlannedRoute) float64 {
			return math.Abs(float64(c.DistanceM)-target)/target + repeatedRouteFraction(c.Points)
		}
		return score(candidates[i]) < score(candidates[j])
	})
	result := make([]PlannedRoute, 0, 2)
	for _, c := range candidates {
		duplicate := false
		for _, kept := range result {
			if routeOverlap(c.Points, kept.Points) > .85 {
				duplicate = true
				break
			}
		}
		if !duplicate {
			result = append(result, c)
		}
		if len(result) == 2 {
			break
		}
	}
	if len(result) == 0 {
		if unavailable || ctx.Err() != nil {
			return nil, ErrUnavailable
		}
		return nil, ErrNoRoute
	}
	p.mu.Lock()
	if len(p.cache) >= 8 {
		clear(p.cache)
	}
	p.cache[key] = planCacheEntry{result, time.Now().Add(10 * time.Minute)}
	p.mu.Unlock()
	return result, nil
}
func validPlannedLoop(r SnappedRoute, start Point) bool {
	if len(r.Points) < 3 || len(r.Points) > 10000 || r.DistanceM <= 0 {
		return false
	}
	for _, p := range r.Points {
		if !validPoint(p) || math.IsNaN(p.Elevation) || math.IsInf(p.Elevation, 0) {
			return false
		}
	}
	return HaversineMeters(r.Points[0], start) <= 300 && HaversineMeters(r.Points[0], r.Points[len(r.Points)-1]) <= 1
}
func routeEdges(points []Point) (map[string]float64, float64, float64) {
	edges := map[string]float64{}
	total, repeated := 0., 0.
	for i := 1; i < len(points); i++ {
		a, b := points[i-1], points[i]
		d := HaversineMeters(a, b)
		if d < 3 {
			continue
		}
		// Quantized, undirected road edges also catch reversed traversal.
		x, y := fmt.Sprintf("%.4f,%.4f", a.Longitude, a.Latitude), fmt.Sprintf("%.4f,%.4f", b.Longitude, b.Latitude)
		if x > y {
			x, y = y, x
		}
		key := x + ":" + y
		if _, seen := edges[key]; seen {
			repeated += d
		}
		edges[key] += d
		total += d
	}
	return edges, total, repeated
}
func repeatedRouteFraction(points []Point) float64 {
	_, total, repeated := routeEdges(points)
	if total == 0 {
		return 1
	}
	return repeated / total
}
func routeOverlap(a, b []Point) float64 {
	x, total, _ := routeEdges(a)
	y, _, _ := routeEdges(b)
	shared := 0.
	for edge, d := range x {
		if other, ok := y[edge]; ok {
			shared += min(d, other)
		}
	}
	if total == 0 {
		return 1
	}
	return shared / total
}
