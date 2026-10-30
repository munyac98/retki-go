package assistant

import (
	"encoding/json"
	"testing"
)

func TestTripIntentRejectsCoordinatesAndPreservesOrderedRequirements(t *testing.T) {
	decode := func(raw string) (TripPlan, error) {
		var fields map[string]json.RawMessage
		_ = json.Unmarshal([]byte(raw), &fields)
		return DecodeTripPlan(fields)
	}
	p, err := decode(`{"startQuery":"Durand Coffee Hamilton","distanceKm":50,"stops":[{"query":"Dundas Driving Park","fraction":0.25},{"query":"Grain and Grit","fraction":0.75,"kind":"cafe"}],"preference":"less_climbing"}`)
	if err != nil || !p.Valid(false) || len(p.Stops) != 2 || !p.UseExisting || p.CafeFraction != .5 {
		t.Fatalf("incomplete plan: %+v %v", p, err)
	}
	for _, raw := range []string{`{"distanceKm":50,"startQuery":"Hamilton","longitude":-79.9}`, `{"distanceKm":50,"startQuery":"Hamilton","stops":[{"query":"Cafe","fraction":0.5,"latitude":43}]}`} {
		if _, err := decode(raw); err == nil {
			t.Fatal("model-supplied coordinates accepted")
		}
	}
	for _, raw := range []string{`{"distanceKm":0,"startQuery":"Hamilton"}`, `{"distanceKm":50}`, `{"distanceKm":50,"useCurrentStart":true}`, `{"distanceKm":50,"startQuery":"Hamilton","keepFirstKm":45}`, `{"distanceKm":50,"startQuery":"Hamilton","stops":[{"query":"Return","fraction":0.8},{"query":"Outbound","fraction":0.2}]}`} {
		value, err := decode(raw)
		if err == nil && value.Valid(false) {
			t.Fatalf("invalid plan accepted: %s", raw)
		}
	}
	p.UseCurrentStart = true
	p.StartQuery = ""
	if !p.Valid(true) {
		t.Fatal("existing start cannot be used")
	}
}
func TestRouteToolSchemaIncludesTypedTripPlanning(t *testing.T) {
	var schema map[string]any
	if json.Unmarshal(schemaFor(Context{Scope: "route"}), &schema) != nil {
		t.Fatal("invalid schema")
	}
	choices := schema["properties"].(map[string]any)["changes"].(map[string]any)["items"].(map[string]any)["anyOf"].([]any)
	fields := choices[1].(map[string]any)["properties"].(map[string]any)["values"].(map[string]any)
	if fields["additionalProperties"] != false {
		t.Fatal("unknown planner inputs allowed")
	}
	properties := fields["properties"].(map[string]any)
	if properties["stops"].(map[string]any)["type"] != "array" || properties["distanceKm"].(map[string]any)["type"] != "number" {
		t.Fatal("trip intent must be typed")
	}
	if _, ok := properties["coordinates"]; ok {
		t.Fatal("model must not invent geometry")
	}
}

func TestObservedGenericCafeAliasUsesCategorySearch(t *testing.T) {
	raw := `{"message":"Review","changes":[{"type":"route.plan","values":{"cafe":false,"cafeFraction":0.5,"distanceKm":50,"keepFirstKm":0,"preference":"balanced","rideType":"road","startQuery":"Durand Coffee, Hamilton","stops":[{"query":"Dundas Driving Park, Hamilton","fraction":0.25},{"query":"café","fraction":0.5,"kind":"cafe"},{"query":"Bayfront Park, Hamilton","fraction":0.75}],"useCurrentStart":false,"useExisting":true}}]}`
	var proposal Proposal
	_ = json.Unmarshal([]byte(raw), &proposal)
	if !NormalizeTripPlanProposal(&proposal) {
		t.Fatal("generic café alias rejected")
	}
	plan, err := DecodeTripPlan(proposal.Changes[0].Values)
	if err != nil || !plan.Cafe || len(plan.Stops) != 2 || plan.Stops[0].Query != "Dundas Driving Park, Hamilton" || plan.Stops[1].Query != "Bayfront Park, Hamilton" {
		t.Fatalf("requirements lost: %+v %v", plan, err)
	}
}

func TestRefinementCannotRetypeAnUnchangedParkAsCafe(t *testing.T) {
	prior := TripPlan{Stops: []TripStop{{Query: "Dundas Driving Park, Hamilton", Fraction: .25}}}
	var proposal Proposal
	_ = json.Unmarshal([]byte(`{"message":"Review","changes":[{"type":"route.plan","values":{"startQuery":"Hamilton","distanceKm":60,"stops":[{"query":"Dundas Driving Park, Hamilton","fraction":0.25,"kind":"cafe"},{"query":"Pier 4 Park, Hamilton","fraction":0.75}],"cafe":true}}]}`), &proposal)
	if !NormalizeTripPlanProposal(&proposal, &prior) {
		t.Fatal("normalization failed")
	}
	plan, _ := DecodeTripPlan(proposal.Changes[0].Values)
	if plan.Stops[0].Kind != "" || !plan.Cafe || plan.Stops[1].Query != "Pier 4 Park, Hamilton" {
		t.Fatal("stop meaning changed during unrelated refinement")
	}
}

func TestTripClimbingAndQuietRoadsAreIndependent(t *testing.T) {
	for _, preference := range []string{"balanced", "less_climbing", "more_climbing"} {
		raw := []byte(`{"startQuery":"Hamilton","distanceKm":50,"quietRoads":true,"preference":"` + preference + `"}`)
		var values map[string]json.RawMessage
		_ = json.Unmarshal(raw, &values)
		plan, err := DecodeTripPlan(values)
		if err != nil || !plan.Valid(false) || !plan.QuietRoads || plan.Preference != preference {
			t.Fatalf("lost independent preference: %+v %v", plan, err)
		}
	}
	var old map[string]json.RawMessage
	_ = json.Unmarshal([]byte(`{"startQuery":"Hamilton","distanceKm":50,"preference":"quiet"}`), &old)
	plan, err := DecodeTripPlan(old)
	if err != nil || !plan.Valid(false) || plan.Preference != "balanced" || !plan.QuietRoads {
		t.Fatal("existing quiet plan lost its intent")
	}
}

func TestDestinationPlanningDoesNotRequireDistance(t *testing.T) {
	var fields map[string]json.RawMessage
	_ = json.Unmarshal([]byte(`{"startQuery":"Hamilton","stops":[{"query":"Cambridge","fraction":0.5}]}`), &fields)
	plan, err := DecodeTripPlan(fields)
	if err != nil || !plan.Valid(false) || plan.DistanceKM != 0 {
		t.Fatalf("distance unexpectedly required: %+v %v", plan, err)
	}
	plan.KeepFirstKM = 1
	if plan.Valid(false) {
		t.Fatal("fixed prefix accepted without a target")
	}
	plan.KeepFirstKM = 0
	plan.Stops = nil
	if plan.Valid(false) {
		t.Fatal("unbounded loop without stops accepted")
	}
}
