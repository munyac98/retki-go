package routes

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"sort"
	"strings"
	"sync"
	"time"
)

type LoopEngine interface {
	RoundTrip(context.Context, Point, int, int, string) (SnappedRoute, error)
}
type PlanRequest struct {
	Stops          []PlanStop `json:"stops,omitempty"`
	Prefix         []Point    `json:"prefix,omitempty"`
	Base           []Point    `json:"base,omitempty"`
	Preference     string     `json:"preference,omitempty"`
	QuietRoads     bool       `json:"quietRoads,omitempty"`
	AllowRetracing bool       `json:"allowRetracing,omitempty"`
	UseExisting    bool       `json:"useExisting"`
	Start          *Point     `json:"start"`
	DistanceKM     float64    `json:"distanceKm"`
	RideType       string     `json:"rideType"`
	Heading        int        `json:"heading"`
}
type PlannedRoute struct {
	Stops      []PlanStop `json:"stops,omitempty"`
	SourceName string     `json:"sourceName,omitempty"`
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
	if len(r.Stops) > 4 || len(r.Prefix) > 10000 || len(r.Base) > 10000 || !listedPlanPreference(r.Preference) {
		return false
	}
	last := 0.
	for _, stop := range r.Stops {
		if !validPoint(stop.Point) || len(strings.TrimSpace(stop.Label)) < 1 || len(stop.Label) > 500 || math.IsNaN(stop.Fraction) || stop.Fraction < .05 || stop.Fraction > .95 || stop.Fraction < last || (stop.Kind != "" && stop.Kind != "cafe") {
			return false
		}
		last = stop.Fraction
	}
	for _, path := range [][]Point{r.Prefix, r.Base} {
		for _, point := range path {
			if !validPoint(point) || math.IsNaN(point.Elevation) || math.IsInf(point.Elevation, 0) {
				return false
			}
		}
	}
	if len(r.Prefix) > 0 {
		distance, _ := routeMetrics(r.Prefix)
		if len(r.Prefix) < 2 || r.Start == nil || HaversineMeters(*r.Start, r.Prefix[0]) > 300 || distance <= 0 || float64(distance) >= r.DistanceKM*800 {
			return false
		}
	}
	if len(r.Base) > 0 {
		if len(r.Base) < 3 || r.Start == nil || HaversineMeters(*r.Start, r.Base[0]) > 300 || HaversineMeters(r.Base[0], r.Base[len(r.Base)-1]) > 1 {
			return false
		}
	}
	automatic := r.DistanceKM == 0 && len(r.Stops) > 0 && len(r.Prefix) == 0
	return r.Start != nil && validPoint(*r.Start) && !math.IsNaN(r.DistanceKM) && (automatic || (r.DistanceKM >= 5 && r.DistanceKM <= 150)) && validRideType(r.RideType) && r.Heading >= 0 && r.Heading < 360
}

// Plan is deliberately bounded: one active planner, four upstream calls, two
// candidates, and a tiny expiring cache. It never reads or writes saved routes.
func (p *RoundTripPlanner) Plan(ctx context.Context, r PlanRequest) ([]PlannedRoute, error) {
	return p.PlanWithSources(ctx, r, nil)
}
func (p *RoundTripPlanner) PlanWithSources(ctx context.Context, r PlanRequest, sources []PlanSource) ([]PlannedRoute, error) {
	if p.engine == nil {
		return nil, ErrUnavailable
	}
	if !ValidPlanRequest(r) {
		return nil, ErrInvalidInput
	}
	automatic := r.DistanceKM == 0
	if automatic {
		sources = nil
	} // No target-distance lookup for destination-led trips.
	minimum := 0.
	previous := *r.Start
	for _, stop := range r.Stops {
		minimum += HaversineMeters(previous, stop.Point)
		previous = stop.Point
	}
	minimum += HaversineMeters(previous, *r.Start)
	if (!automatic && minimum > r.DistanceKM*1150) || (automatic && minimum > 150000) {
		return nil, ErrNoRoute
	}
	raw, _ := json.Marshal(r)
	key := fmt.Sprintf("%x", sha256.Sum256(raw))
	cacheable := len(sources) == 0 && len(r.Base) == 0 && len(r.Prefix) == 0
	p.mu.Lock()
	cached, ok := p.cache[key]
	p.mu.Unlock()
	if cacheable && ok && time.Now().Before(cached.expires) {
		return cached.routes, nil
	}
	select {
	case p.slots <- struct{}{}:
		defer func() { <-p.slots }()
	default:
		return nil, ErrUnavailable
	}
	ctx, cancel := context.WithTimeout(ctx, 25*time.Second)
	defer cancel()
	target := r.DistanceKM * 1000
	if automatic {
		// Scale for ranking, never a promised ride length.
		target = max(minimum, 1000)
	}
	radius := int(target / 8)
	var candidates []PlannedRoute
	add := func(route SnappedRoute, stops []PlanStop, source string) {
		if cleaned, changed := trimPlanSpurs(route, r); changed {
			route = cleaned
			if len(route.Points) < 3 {
				return
			}
			var ok bool
			stops, ok = inspectPlanStops(route, r.Stops, automatic)
			if !ok {
				return
			}
		}
		deviation := math.Abs(float64(route.DistanceM)-target) / target
		maxRepetition := .35
		if r.RideType == "road" {
			maxRepetition = .2
		}
		if r.AllowRetracing {
			maxRepetition = 1
		}
		if !validPlannedLoop(route, *r.Start) || (!automatic && deviation > .15) || (automatic && route.DistanceM > 150000) || repeatedRouteFraction(route.Points) > maxRepetition {
			return
		}
		candidate := PlannedRoute{SnappedRoute: route, Stops: stops, SourceName: source, DeviationPercent: int(math.Round((float64(route.DistanceM) - target) / target * 100))}
		if automatic {
			candidate.DeviationPercent = 0
		}
		step := max(1, (len(route.Points)-1)/12)
		for j := 0; j < len(route.Points)-1; j += step {
			candidate.Waypoints = append(candidate.Waypoints, route.Points[j])
		}
		candidate.Waypoints = append(candidate.Waypoints, route.Points[len(route.Points)-1])
		candidates = append(candidates, candidate)
	}
	constrained := len(r.Stops) > 0 || len(r.Prefix) > 0
	// At most two saved seeds, never cached across owners or sent to Claude.
	for _, source := range sources[:min(len(sources), 2)] {
		var route SnappedRoute
		var stops []PlanStop
		var err error
		if r.RideType == "road" && !constrained {
			// Stored geometry has no access tags. Re-route its anchors through
			// the checked road profile instead of bypassing suitability checks.
			points := make([]Point, 13)
			for i := range points {
				points[i] = pointAlong(source.Route.Points, float64(i)/12)
			}
			route, err = p.routeVia(ctx, points, r)
		} else {
			route, stops, err = p.constrain(ctx, source.Route, r)
		}
		if err == nil {
			add(route, stops, source.Name)
		}
	}
	if len(r.Base) > 0 {
		base := SnappedRoute{Points: r.Base, ElevationAvailable: true}
		base.DistanceM, base.ElevationGain = routeMetrics(base.Points)
		for _, point := range base.Points {
			base.ElevationAvailable = base.ElevationAvailable && knownElevation(point)
		}
		route, stops, err := p.refineBase(ctx, base, r)
		if err != nil {
			return nil, err
		}
		add(route, stops, "")
	}
	attempts := 4
	if r.RideType == "road" && !constrained {
		attempts -= min(len(sources), 2)
	}
	if constrained {
		attempts = max(1, 2-min(len(sources), 2))
	}
	if len(r.Base) > 0 {
		attempts = 0
	}
	unavailable := false
	// A distant destination must shape the trip, rather than being bolted onto
	// an unrelated loop near the start. Keep fixed-prefix/base refinements on
	// their existing path, and stay within the same four routing calls.
	if len(r.Prefix) == 0 && len(r.Base) == 0 && distantPlanStop(r) {
		for i := 0; i < 4-min(len(sources), 2); i++ {
			if ctx.Err() != nil {
				break
			}
			route, err := p.routeVia(ctx, stopLoopWaypoints(r, i), r)
			if err != nil {
				unavailable = unavailable || !errors.Is(err, ErrNoRoute)
				continue
			}
			stops, ok := inspectPlanStops(route, r.Stops, automatic)
			if ok {
				add(route, stops, "")
			}
		}
		attempts = 0
	}
	bestHeading, bestRadius, bestDistance := r.Heading, radius, 0
	bestDeviation := math.Inf(1)
	for i := 0; i < attempts; i++ {
		if ctx.Err() != nil {
			break
		}
		heading := (r.Heading + (i%3)*120) % 360
		if i == attempts-1 && i > 0 && bestDistance > 0 {
			heading = bestHeading
			radius = int(float64(bestRadius) * target / float64(bestDistance))
		}
		searchRadius := max(100, min(radius, 50000))
		started := time.Now()
		// Uphill penalties can send the search into a different area entirely.
		// Sample both profiles within the same call budget, then compare actual
		// climbing. A hill-seeking profile alone can produce a flatter loop.
		searchPreference := r.Preference
		if r.Preference == "less_climbing" || r.Preference == "more_climbing" {
			searchPreference = "less_climbing"
			if i%2 == 1 {
				searchPreference = "more_climbing"
			}
		}
		route, err := p.roundTrip(ctx, *r.Start, searchRadius, heading, r.RideType, searchPreference, r.QuietRoads)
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
		if !r.AllowRetracing && repeatedRouteFraction(route.Points) > .35 {
			continue
		}
		if !constrained && deviation < bestDeviation {
			bestDeviation = deviation
			bestHeading = heading
			bestRadius = searchRadius
			bestDistance = route.DistanceM
		}
		if deviation > .35 && !constrained {
			continue
		}
		route, stops, err := p.constrain(ctx, route, r)
		if err != nil {
			unavailable = unavailable || !errors.Is(err, ErrNoRoute)
			continue
		}
		if constrained && validPlannedLoop(route, *r.Start) {
			actualDeviation := math.Abs(float64(route.DistanceM)-target) / target
			if actualDeviation < bestDeviation {
				bestDeviation = actualDeviation
				bestHeading = heading
				bestRadius = searchRadius
				bestDistance = route.DistanceM
			}
			radius = int(float64(searchRadius) * max(.5, min(target/float64(route.DistanceM), 1.8)))
		}
		add(route, stops, "")
	}
	sort.SliceStable(candidates, func(i, j int) bool {
		score := func(c PlannedRoute) float64 {
			if automatic {
				// Favour a direct trip; avoid padding it to an invented kilometre target.
				elevation := planCandidateScore(c, target, r.Preference) - math.Abs(float64(c.DistanceM)-target)/target - repeatedRouteFraction(c.Points)
				return float64(c.DistanceM)/target + repeatedRouteFraction(c.Points)*2 + elevation
			}
			return planCandidateScore(c, target, r.Preference)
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
	if cacheable {
		p.mu.Lock()
		if len(p.cache) >= 8 {
			clear(p.cache)
		}
		p.cache[key] = planCacheEntry{result, time.Now().Add(10 * time.Minute)}
		p.mu.Unlock()
	}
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

func listedPlanPreference(value string) bool {
	return value == "" || value == "balanced" || value == "less_climbing" || value == "more_climbing" || value == "quiet"
}
func (p *RoundTripPlanner) roundTrip(ctx context.Context, start Point, radius, heading int, rideType, preference string, quiet bool) (SnappedRoute, error) {
	if engine, ok := p.engine.(interface {
		RoundTripPreferred(context.Context, Point, int, int, string, string, bool) (SnappedRoute, error)
	}); ok {
		return engine.RoundTripPreferred(ctx, start, radius, heading, rideType, preference, quiet)
	}
	return p.engine.RoundTrip(ctx, start, radius, heading, rideType)
}

// Compare climbing per kilometre so a longer candidate does not win just by
// being longer. Unknown elevation must never look like a flat or hilly route.
// The bounded hill reward cannot overcome access, distance or repetition gates.
func planCandidateScore(c PlannedRoute, target float64, preference string) float64 {
	score := math.Abs(float64(c.DistanceM)-target)/target + repeatedRouteFraction(c.Points)
	if preference != "less_climbing" && preference != "more_climbing" {
		return score
	}
	if !c.ElevationAvailable {
		return score + 10
	}
	climbing := max(0, float64(c.ElevationGain)) / max(float64(c.DistanceM), 1)
	if preference == "less_climbing" {
		return score + climbing*40
	}
	return score - climbing/(climbing+.01)
}
