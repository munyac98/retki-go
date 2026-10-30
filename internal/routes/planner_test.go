package routes

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"testing"
)

type loopFixture struct {
	calls   int
	failure error
	routes  []SnappedRoute
}

func (f *loopFixture) RoundTrip(ctx context.Context, _ Point, _, _ int, _ string) (SnappedRoute, error) {
	f.calls++
	if ctx.Err() != nil {
		return SnappedRoute{}, ctx.Err()
	}
	if f.failure != nil {
		return SnappedRoute{}, f.failure
	}
	return f.routes[(f.calls-1)%len(f.routes)], nil
}
func loopPlanFixture() (PlanRequest, SnappedRoute) {
	start := Point{Longitude: -79.9, Latitude: 43.25}
	points := []Point{start, {Longitude: -79.89, Latitude: 43.25}, {Longitude: -79.89, Latitude: 43.26}, {Longitude: -79.9, Latitude: 43.26}, start}
	return PlanRequest{Start: &start, DistanceKM: 5, RideType: "road", Heading: 20}, SnappedRoute{Points: points, DistanceM: 5000}
}
func TestRoundTripPlanBoundsDedupAndCache(t *testing.T) {
	input, route := loopPlanFixture()
	engine := &loopFixture{routes: []SnappedRoute{route}}
	p := NewRoundTripPlanner(engine, nil)
	for i := 0; i < 2; i++ {
		got, err := p.Plan(context.Background(), input)
		if err != nil || len(got) != 1 || len(got[0].Waypoints) < 3 {
			t.Fatalf("candidates=%v error=%v", got, err)
		}
	}
	if engine.calls != 4 {
		t.Fatalf("upstream calls=%d, want four with second request cached", engine.calls)
	}
	input.DistanceKM = 151
	if _, err := p.Plan(context.Background(), input); !errors.Is(err, ErrInvalidInput) {
		t.Fatal("unbounded distance accepted")
	}
	if engine.calls != 4 {
		t.Fatal("invalid request called provider")
	}
}
func TestRoundTripPlanRejectsOpenDistantAndBacktrackingRoutes(t *testing.T) {
	input, route := loopPlanFixture()
	for _, kind := range []string{"open", "too far", "backtracking"} {
		t.Run(kind, func(t *testing.T) {
			invalid := route
			invalid.Points = append([]Point(nil), route.Points...)
			switch kind {
			case "open":
				invalid.Points = invalid.Points[:len(invalid.Points)-1]
			case "too far":
				invalid.DistanceM = 15000
			case "backtracking":
				invalid.Points = []Point{route.Points[0], route.Points[1], route.Points[0], route.Points[1], route.Points[0]}
			}
			p := NewRoundTripPlanner(&loopFixture{routes: []SnappedRoute{invalid}}, nil)
			if _, err := p.Plan(context.Background(), input); !errors.Is(err, ErrNoRoute) {
				t.Fatalf("bad candidate accepted: %v", err)
			}
		})
	}
}
func TestRoundTripPlanFailsPromptlyWhenBusyOrUnavailable(t *testing.T) {
	input, _ := loopPlanFixture()
	engine := &loopFixture{failure: ErrUnavailable}
	p := NewRoundTripPlanner(engine, nil)
	p.slots <- struct{}{}
	if _, err := p.Plan(context.Background(), input); !errors.Is(err, ErrUnavailable) || engine.calls != 0 {
		t.Fatal("busy planner queued work")
	}
	<-p.slots
	if _, err := p.Plan(context.Background(), input); !errors.Is(err, ErrUnavailable) || engine.calls != 4 {
		t.Fatal("provider failure was not bounded")
	}
}
func TestBRouterRoundTripParametersAndNoBatchRetries(t *testing.T) {
	calls := 0
	client := &http.Client{Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
		calls++
		q := r.URL.Query()
		if q.Get("lonlats") != "-79.900000,43.250000,r" || q.Get("roundTripDistance") != "2000" || q.Get("roundTripStartDirection") != "270" || q.Get("profile") != "fastbike" {
			t.Fatal("wrong native loop parameters")
		}
		if _, err := strconv.Atoi(q.Get("roundTripPoints")); err != nil {
			t.Fatal("missing point count")
		}
		return response(503, "busy", nil), nil
	})}
	input, _ := loopPlanFixture()
	_, err := NewBRouter("https://router.example/", client).RoundTrip(context.Background(), *input.Start, 2000, 270, "road")
	if !errors.Is(err, ErrUnavailable) || calls != 1 {
		t.Fatal("native loop multiplied retries")
	}
}

func TestPlannedRouteJSONIncludesWaypointsAndComparison(t *testing.T) {
	input, route := loopPlanFixture()
	route.ElevationAvailable = true
	raw, err := json.Marshal(PlannedRoute{SnappedRoute: route, Waypoints: []Point{*input.Start, route.Points[1], *input.Start}, DeviationPercent: 7})
	if err != nil {
		t.Fatal(err)
	}
	var value struct {
		Points    []map[string]any `json:"points"`
		Waypoints []Point          `json:"waypoints"`
		Deviation int              `json:"deviationPercent"`
	}
	if json.Unmarshal(raw, &value) != nil || len(value.Waypoints) != 3 || value.Deviation != 7 || len(value.Points) != 5 {
		t.Fatalf("incomplete plan JSON: %s", raw)
	}
	if elevation, ok := value.Points[0]["elevation"]; !ok || elevation != float64(0) {
		t.Fatal("sea-level height lost")
	}
}

func TestClimbingRanksKnownElevationWithoutRelaxingDistanceLimits(t *testing.T) {
	input, route := loopPlanFixture()
	flat, hilly, unknown := route, route, route
	flat.ElevationAvailable, flat.ElevationGain = true, 25
	hilly.ElevationAvailable, hilly.ElevationGain = true, 150
	for _, tc := range []struct {
		preference string
		gain       int
	}{{"less_climbing", 25}, {"more_climbing", 150}} {
		input.Preference, input.QuietRoads = tc.preference, true
		engine := &loopFixture{routes: []SnappedRoute{unknown, hilly, flat}}
		got, err := NewRoundTripPlanner(engine, nil).Plan(context.Background(), input)
		if err != nil || len(got) != 1 || !got[0].ElevationAvailable || got[0].ElevationGain != tc.gain || engine.calls != 4 {
			t.Fatalf("%s: routes=%+v error=%v calls=%d", tc.preference, got, err, engine.calls)
		}
	}
	hilly.DistanceM = 6500
	input.Preference = "more_climbing"
	got, err := NewRoundTripPlanner(&loopFixture{routes: []SnappedRoute{hilly, flat}}, nil).Plan(context.Background(), input)
	if err != nil || len(got) != 1 || got[0].ElevationGain != 25 {
		t.Fatal("climbing preference bypassed target distance limit")
	}
}

type preferenceLoopFixture struct {
	loopFixture
	preferences []string
	quiet       []bool
}

func (f *preferenceLoopFixture) RoundTripPreferred(ctx context.Context, start Point, radius, heading int, rideType, preference string, quiet bool) (SnappedRoute, error) {
	f.preferences = append(f.preferences, preference)
	f.quiet = append(f.quiet, quiet)
	return f.RoundTrip(ctx, start, radius, heading, rideType)
}
func TestClimbingSamplesBothProfilesWithinExistingBudget(t *testing.T) {
	input, route := loopPlanFixture()
	input.Preference, input.QuietRoads = "more_climbing", true
	engine := &preferenceLoopFixture{loopFixture: loopFixture{routes: []SnappedRoute{route}}}
	_, err := NewRoundTripPlanner(engine, nil).Plan(context.Background(), input)
	if err != nil || len(engine.preferences) != 4 {
		t.Fatalf("unexpected search budget: %v %v", engine.preferences, err)
	}
	for i, preference := range engine.preferences {
		want := "less_climbing"
		if i%2 == 1 {
			want = "more_climbing"
		}
		if preference != want || !engine.quiet[i] {
			t.Fatal("search lost shared profile sampling or quiet-road preference")
		}
	}
}
