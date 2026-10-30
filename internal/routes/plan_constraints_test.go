package routes

import (
	"context"
	"errors"
	"math"
	"testing"
)

type constrainedFixture struct {
	loopFixture
	snapCalls   int
	sent        []Point
	ignoreStops bool
}

func (f *constrainedFixture) Snap(_ context.Context, points []Point, _ string) (SnappedRoute, error) {
	f.snapCalls++
	f.sent = append([]Point{}, points...)
	if f.ignoreStops {
		return f.routes[0], nil
	}
	route := SnappedRoute{Points: points}
	route.DistanceM, route.ElevationGain = routeMetrics(points)
	return route, nil
}
func TestRequiredStopsPreserveOrderAndCannotBeSilentlySkipped(t *testing.T) {
	input, route := loopPlanFixture()
	a, b := route.Points[1], route.Points[2]
	input.Stops = []PlanStop{{Point: a, Label: "Outbound park", Fraction: .4}, {Point: b, Label: "Coffee", Kind: "cafe", Fraction: .4}}
	engine := &constrainedFixture{loopFixture: loopFixture{routes: []SnappedRoute{route}}}
	p := NewRoundTripPlanner(engine, nil)
	_, stops, err := p.constrain(context.Background(), route, input)
	if err != nil || len(stops) != 2 || stops[1].AtKM < stops[0].AtKM {
		t.Fatalf("ordered stops missing: %+v %v", stops, err)
	}
	foundA, foundB := -1, -1
	for i, point := range engine.sent {
		if point == a {
			foundA = i
		}
		if point == b {
			foundB = i
		}
	}
	if foundA < 0 || foundB <= foundA {
		t.Fatal("one mandatory stop erased another nearby stop")
	}
	engine.ignoreStops = true
	input.Stops = []PlanStop{{Point: Point{Longitude: -79.5, Latitude: 43.5}, Label: "Unreachable cafe", Fraction: .5}}
	if _, _, err := p.constrain(context.Background(), route, input); !errors.Is(err, ErrNoRoute) {
		t.Fatal("unvisited stop accepted")
	}
}
func TestPlanningKeepsFixedPrefixGeometryExactly(t *testing.T) {
	input, route := loopPlanFixture()
	input.Prefix = route.Points[:2]
	engine := &constrainedFixture{loopFixture: loopFixture{routes: []SnappedRoute{route}}}
	p := NewRoundTripPlanner(engine, nil)
	result, _, err := p.constrain(context.Background(), route, input)
	if err != nil {
		t.Fatal(err)
	}
	for i, point := range input.Prefix {
		if result.Points[i] != point {
			t.Fatal("fixed prefix changed")
		}
	}
	input.Stops = []PlanStop{{Point: Point{Longitude: -79.5, Latitude: 43.5}, Label: "Missing early stop", Fraction: .05}}
	if _, _, err := p.constrain(context.Background(), route, input); !errors.Is(err, ErrNoRoute) {
		t.Fatal("fixed prefix discarded a required stop")
	}
}
func TestSavedRouteSeedsNeverLeakThroughGlobalCache(t *testing.T) {
	input, route := loopPlanFixture()
	input.RideType = "gravel"
	engine := &loopFixture{routes: []SnappedRoute{route}}
	p := NewRoundTripPlanner(engine, nil)
	for _, name := range []string{"Owner one private loop", "Owner two private loop"} {
		got, err := p.PlanWithSources(context.Background(), input, []PlanSource{{Route: route, Name: name}})
		if err != nil || len(got) != 1 || got[0].SourceName != name {
			t.Fatalf("wrong private source: %+v %v", got, err)
		}
	}
	got, err := p.Plan(context.Background(), input)
	if err != nil || got[0].SourceName != "" {
		t.Fatal("private source escaped into shared results")
	}
}

func TestImpossibleStopDistanceDoesNotSpendRoutingCalls(t *testing.T) {
	input, route := loopPlanFixture()
	engine := &loopFixture{routes: []SnappedRoute{route}}
	input.Stops = []PlanStop{{Point: Point{Longitude: 10, Latitude: 50}, Label: "Far away", Fraction: .5}}
	_, err := NewRoundTripPlanner(engine, nil).Plan(context.Background(), input)
	if !errors.Is(err, ErrNoRoute) || engine.calls != 0 {
		t.Fatal("impossible trip used upstream routing")
	}
}

func TestStopOnLongRoadEdgeIsMatchedBetweenVertices(t *testing.T) {
	points := []Point{{Longitude: 0, Latitude: 0}, {Longitude: .04, Latitude: 0}, {Longitude: .04, Latitude: .04}, {Longitude: 0, Latitude: 0}}
	distance, _ := routeMetrics(points)
	route := SnappedRoute{Points: points, DistanceM: distance}
	stops, ok := inspectPlanStops(route, []PlanStop{{Point: Point{Longitude: .02, Latitude: 0}, Label: "Roadside cafe", Fraction: .2}})
	if !ok || len(stops) != 1 || stops[0].AtKM < 2 || stops[0].AtKM > 2.5 {
		t.Fatal("roadside stop between geometry vertices was missed")
	}
}

func TestCafeAlreadyAlongPreviewDoesNotRedrawTheLoop(t *testing.T) {
	input, route := loopPlanFixture()
	input.Stops = []PlanStop{{Point: route.Points[1], Label: "Roadside cafe", Kind: "cafe", Fraction: .25}}
	engine := &constrainedFixture{loopFixture: loopFixture{routes: []SnappedRoute{route}}}
	result, stops, err := NewRoundTripPlanner(engine, nil).refineBase(context.Background(), route, input)
	if err != nil || len(stops) != 1 || len(result.Points) != len(route.Points) || len(engine.sent) != 0 {
		t.Fatal("existing route was needlessly redrawn for an on-route café")
	}
	for i, point := range route.Points {
		if result.Points[i] != point {
			t.Fatal("unaffected route geometry changed")
		}
	}
}

func TestReturnStopUsesReturnPathInsteadOfDraggingRouteOutAgain(t *testing.T) {
	_, route := loopPlanFixture()
	route.DistanceM, route.ElevationGain = routeMetrics(route.Points)
	stop := PlanStop{Point: pointAlong(route.Points, .9), Label: "Return park", Fraction: .75}
	insertion := nearbyInsertionFraction(route, stop, .55, .95)
	if insertion < .85 || insertion > .95 {
		t.Fatalf("return stop forced away from its actual road position: %f", insertion)
	}
}
func TestCafeDetourPreservesTheUnaffectedPreview(t *testing.T) {
	points := make([]Point, 0, 61)
	for i := 0; i <= 60; i++ {
		angle := float64(i) * 2 * math.Pi / 60
		points = append(points, Point{Longitude: math.Cos(angle) * .012, Latitude: math.Sin(angle) * .012})
	}
	route := SnappedRoute{Points: points}
	route.DistanceM, route.ElevationGain = routeMetrics(points)
	cafe := pointAlong(points, .5)
	cafe.Longitude -= .003
	request := PlanRequest{Start: &points[0], DistanceKM: float64(route.DistanceM) / 1000, RideType: "road", Stops: []PlanStop{{Point: cafe, Label: "Cafe detour", Kind: "cafe", Fraction: .5}}}
	request.Prefix, _ = splitPlanPath(points, float64(route.DistanceM)*.217)
	engine := &constrainedFixture{loopFixture: loopFixture{routes: []SnappedRoute{route}}}
	result, stops, err := NewRoundTripPlanner(engine, nil).refineBase(context.Background(), route, request)
	if err != nil || len(stops) != 1 || len(engine.sent) != 3 {
		t.Fatalf("detour failed: %v %v", stops, err)
	}
	for i, point := range points {
		if i > 25 && i < 35 {
			continue
		}
		found := false
		for _, kept := range result.Points {
			if kept == point {
				found = true
				break
			}
		}
		if !found {
			t.Fatalf("unaffected original point %d changed", i)
		}
	}
	request.Prefix[len(request.Prefix)-1].Latitude += .001
	if _, _, err := NewRoundTripPlanner(engine, nil).refineBase(context.Background(), route, request); !errors.Is(err, ErrNoRoute) {
		t.Fatal("a fixed beginning that differs from the preview was accepted")
	}
}

func TestDistantStopShapesLoopWithoutLocalLoopDetour(t *testing.T) {
	input, route := loopPlanFixture()
	input.Stops = []PlanStop{{Point: route.Points[2], Label: "Destination cafe", Kind: "cafe", Fraction: .5}}
	engine := &constrainedFixture{loopFixture: loopFixture{routes: []SnappedRoute{route}}}
	got, err := NewRoundTripPlanner(engine, nil).Plan(context.Background(), input)
	if err != nil || len(got) == 0 || engine.calls != 0 || engine.snapCalls != 4 {
		t.Fatalf("destination-led loop failed: routes=%+v error=%v localLoops=%d routes=%d", got, err, engine.calls, engine.snapCalls)
	}
	for _, candidate := range got {
		if len(candidate.Stops) != 1 || candidate.Stops[0].Label != "Destination cafe" || math.Abs(float64(candidate.DistanceM)-5000) > 750 {
			t.Fatal("destination or distance constraint lost")
		}
	}
}

func TestDestinationDistanceIsCalculatedWithoutPaddingToTarget(t *testing.T) {
	input, route := loopPlanFixture()
	input.DistanceKM = 0
	input.Stops = []PlanStop{{Point: route.Points[1], Label: "Nearby cafe", Fraction: .5}}
	engine := &constrainedFixture{loopFixture: loopFixture{routes: []SnappedRoute{route}}}
	got, err := NewRoundTripPlanner(engine, nil).Plan(context.Background(), input)
	if err != nil || len(got) == 0 || got[0].DistanceM >= 5000 || len(got[0].Stops) != 1 || got[0].DeviationPercent != 0 || engine.calls != 0 || engine.snapCalls != 4 {
		t.Fatalf("automatic distance failed: %+v %v", got, err)
	}
	// An ordered destination may be near the beginning; no invented halfway
	// requirement should reject it when there is no distance target.
	input.Stops = []PlanStop{{Point: route.Points[1], Label: "Early stop", Fraction: .9}}
	_, ok := inspectPlanStops(route, input.Stops, true)
	if !ok {
		t.Fatal("automatic trip imposed an invented stop stage")
	}
	input.Stops = nil
	if ValidPlanRequest(input) {
		t.Fatal("distance-free loop accepted without destinations")
	}
}

func TestDistanceFreeLoopRejectsFullRetracingUnlessExplicitlyAllowed(t *testing.T) {
	input, base := loopPlanFixture()
	input.DistanceKM = 0
	input.Stops = []PlanStop{{Point: base.Points[1], Label: "Cafe", Fraction: .5}}
	backtrack := SnappedRoute{Points: []Point{*input.Start, base.Points[1], *input.Start}}
	backtrack.DistanceM, backtrack.ElevationGain = routeMetrics(backtrack.Points)
	engine := &constrainedFixture{loopFixture: loopFixture{routes: []SnappedRoute{backtrack}}, ignoreStops: true}
	planner := NewRoundTripPlanner(engine, nil)
	if _, err := planner.Plan(context.Background(), input); !errors.Is(err, ErrNoRoute) || engine.snapCalls != 4 {
		t.Fatalf("ordinary loop accepted a U-turn route: error=%v calls=%d", err, engine.snapCalls)
	}
	input.AllowRetracing = true
	got, err := planner.Plan(context.Background(), input)
	if err != nil || len(got) != 1 || repeatedRouteFraction(got[0].Points) < .4 {
		t.Fatalf("explicit out-and-back rejected: %+v %v", got, err)
	}
}
