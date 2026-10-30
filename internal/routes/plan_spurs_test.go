package routes

import (
	"context"
	"reflect"
	"testing"
)

func TestPlanSpursRemoveOnlyUnrequestedBacktracking(t *testing.T) {
	input, base := loopPlanFixture()
	for i := range base.Points {
		base.Points[i].Elevation = 100
		base.Points[i].Longitude = input.Start.Longitude + (base.Points[i].Longitude-input.Start.Longitude)*2
		base.Points[i].Latitude = input.Start.Latitude + (base.Points[i].Latitude-input.Start.Latitude)*2
	}
	junction := base.Points[1]
	tip := junction
	tip.Longitude += .006
	tip.Elevation = 150
	points := append([]Point{}, base.Points[:2]...)
	points = append(points, tip, junction)
	points = append(points, base.Points[2:]...)
	original := SnappedRoute{Points: points, ElevationAvailable: true, Surface: &SurfaceReport{}}
	original.DistanceM, original.ElevationGain = routeMetrics(points)
	clean, changed := trimPlanSpurs(original, input)
	if !changed || !reflect.DeepEqual(clean.Points, base.Points) || clean.DistanceM >= original.DistanceM || clean.ElevationGain >= original.ElevationGain || clean.Surface != nil {
		t.Fatal("unnecessary branch or stale metrics/surfaces retained")
	}
	// A café halfway along a long spur edge must protect access even if there
	// isn't a geometry vertex or waypoint directly outside its door.
	input.Stops = []PlanStop{{Point: interpolatePoint(junction, tip, .5), Label: "Required cafe", Fraction: .3}}
	if _, changed := trimPlanSpurs(original, input); changed {
		t.Fatal("required café access was removed")
	}
	input.Stops = nil
	input.AllowRetracing = true
	if _, changed := trimPlanSpurs(original, input); changed {
		t.Fatal("explicit same-road return was changed")
	}
	input.AllowRetracing = false
	input.Prefix = base.Points[:2]
	if _, changed := trimPlanSpurs(original, input); changed {
		t.Fatal("preserved prefix was changed")
	}
	input.Prefix = nil
	input.Base = base.Points
	if _, changed := trimPlanSpurs(original, input); changed {
		t.Fatal("existing preview was rewritten")
	}
	input.Base = nil
	distance, _ := routeMetrics(base.Points)
	input.DistanceKM = float64(distance) / 1000
	engine := &loopFixture{routes: []SnappedRoute{original}}
	plans, err := NewRoundTripPlanner(engine, nil).Plan(context.Background(), input)
	if err != nil || len(plans) != 1 || !reflect.DeepEqual(plans[0].Points, base.Points) || engine.calls != 4 {
		t.Fatalf("planner failed to remove spur within call budget: %v %v", plans, err)
	}
}
