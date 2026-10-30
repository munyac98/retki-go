package web

import (
	"encoding/json"
	"testing"

	"github.com/munyac98/retki-go/internal/assistant"
)

func actionValues(s string) map[string]json.RawMessage {
	var values map[string]json.RawMessage
	if err := json.Unmarshal([]byte(s), &values); err != nil {
		panic(err)
	}
	return values
}

func TestObservedParkTagsDoNotRejectAnOtherwiseValidRefinement(t *testing.T) {
	ctx := assistant.Context{Scope: "route", Route: &assistant.RouteContext{HasStart: true}, Planning: &assistant.TripPlan{Stops: []assistant.TripStop{{Query: "Dundas Driving Park, Hamilton", Fraction: .25}}}}
	proposal := assistant.Proposal{Message: "Keep the first half and return through Pier 4 Park.", Changes: []assistant.Change{{Type: "route.plan", Values: actionValues(`{"cafe":true,"cafeFraction":0.5,"distanceKm":60,"keepFirstKm":26.65,"preference":"less_climbing","rideType":"road","startQuery":"Durand Coffee, Hamilton","stops":[{"query":"Dundas Driving Park, Hamilton","fraction":0.25,"kind":"park"},{"query":"Pier 4 Park, Hamilton","fraction":0.75,"kind":"park"}],"useCurrentStart":false,"useExisting":true}`)}}}
	if !assistant.NormalizeTripPlanProposal(&proposal, ctx.Planning) || !validProposal(proposal, ctx) {
		t.Fatal("descriptive park tags rejected a valid route refinement")
	}
	plan, err := assistant.DecodeTripPlan(proposal.Changes[0].Values)
	if err != nil || len(plan.Stops) != 2 || plan.Stops[1].Query != "Pier 4 Park, Hamilton" || plan.Stops[1].Kind != "" || plan.KeepFirstKM != 26.65 || !plan.Cafe {
		t.Fatal("normalization changed the requested itinerary")
	}
	proposal.Changes[0].Values["stops"] = json.RawMessage(`[{"query":"Pier 4 Park, Hamilton","fraction":0.75,"kind":"unsupported"}]`)
	if !assistant.NormalizeTripPlanProposal(&proposal, ctx.Planning) || validProposal(proposal, ctx) {
		t.Fatal("unknown stop behavior must still be rejected")
	}
}

func TestAssistantCapabilitiesValidateWholeProposal(t *testing.T) {
	route := assistant.Context{Scope: "route", Route: &assistant.RouteContext{DistanceKM: 50, ActiveVariantID: "v1", Variants: []assistant.Entity{{ID: "v1", Name: "Full route"}, {ID: "v2", Name: "Easy"}}, Sections: []assistant.Entity{{ID: "s1", Name: "Hill"}}, Markers: []assistant.Entity{{ID: "m1", Name: "Water"}}, Types: []assistant.Entity{{ID: "social", Name: "Social"}}}}
	form := assistant.Context{Scope: "form", Forms: []assistant.Form{{ID: "repeat", Mode: "create", Fields: actionValues(`{"name":"Friday ride","day_of_week":"5","starts_on":"2026-11-06","ends_on":"2026-11-27","start_time":"07:00","timezone":"America/Toronto","route_id":"r1"}`), Options: map[string][]assistant.Option{"route_id": {{Value: "r1", Label: "Main route"}}}}}}
	for _, test := range []struct {
		name    string
		ctx     assistant.Context
		changes []assistant.Change
		valid   bool
	}{
		{"clarify", route, nil, true},
		{"multi edit", route, []assistant.Change{{Type: "route.style", Target: "v2", Values: actionValues(`{"color":"#228b22","width":8}`)}, {Type: "marker.add", Values: actionValues(`{"label":"Regroup","kind":"regroup","atKm":20}`)}}, true},
		{"section range", route, []assistant.Change{{Type: "section.add", Values: actionValues(`{"name":"Social","fromKm":10,"toKm":20,"annotationTypeId":"social"}`)}}, true},
		{"range outside route", route, []assistant.Change{{Type: "section.add", Values: actionValues(`{"name":"Social","fromKm":10,"toKm":80}`)}}, false},
		{"reversed range", route, []assistant.Change{{Type: "section.add", Values: actionValues(`{"name":"Social","fromKm":20,"toKm":10}`)}}, false},
		{"unknown target", route, []assistant.Change{{Type: "variant.rename", Target: "foreign", Values: actionValues(`{"name":"Easy"}`)}}, false},
		{"unsafe color", route, []assistant.Change{{Type: "route.style", Values: actionValues(`{"color":"url(javascript:alert(1))"}`)}}, false},
		{"legacy animation", route, []assistant.Change{{Type: "route.style", Values: actionValues(`{"animation":true}`)}}, false},
		{"unknown command", route, []assistant.Change{{Type: "route.clear", Values: actionValues(`{}`)}}, false},
		{"geometry and anchors", route, []assistant.Change{{Type: "route.reverse", Values: actionValues(`{}`)}, {Type: "marker.add", Values: actionValues(`{"label":"Water","kind":"water","atKm":20}`)}}, false},
		{"update repeat", form, []assistant.Change{{Type: "form.update", Target: "repeat", Values: actionValues(`{"start_time":"08:00","ends_on":"2026-12-25"}`)}}, true},
		{"invalid repeat range", form, []assistant.Change{{Type: "form.update", Target: "repeat", Values: actionValues(`{"ends_on":"2026-01-01"}`)}}, false},
		{"unknown route assignment", form, []assistant.Change{{Type: "form.update", Target: "repeat", Values: actionValues(`{"route_id":"foreign"}`)}}, false},
		{"visibility forbidden", form, []assistant.Change{{Type: "form.update", Target: "repeat", Values: actionValues(`{"visibility":"public"}`)}}, false},
		{"cross scope", form, []assistant.Change{{Type: "route.style", Values: actionValues(`{"color":"#228b22"}`)}}, false},
		{"null scalar", route, []assistant.Change{{Type: "route.style", Values: actionValues(`{"opacity":null}`)}}, false},
	} {
		t.Run(test.name, func(t *testing.T) {
			if !validAssistantContext(test.ctx) {
				t.Fatal("invalid fixture context")
			}
			if got := validProposal(assistant.Proposal{Message: "Review these changes", Changes: test.changes}, test.ctx); got != test.valid {
				t.Fatalf("valid=%v want %v", got, test.valid)
			}
		})
	}
}

func TestAssistantContextRejectsArbitraryFieldsAndConversationGrowth(t *testing.T) {
	for _, ctx := range []assistant.Context{
		{Scope: "form", Forms: []assistant.Form{{ID: "ride", Mode: "edit", Fields: actionValues(`{"visibility":"public"}`)}}},
		{Scope: "form", Forms: []assistant.Form{{ID: "users", Mode: "edit", Fields: actionValues(`{"name":"admin"}`)}}},
		{Scope: "route", Route: &assistant.RouteContext{ActiveVariantID: "missing"}},
		{Scope: "route", Route: &assistant.RouteContext{}, Conversation: make([]assistant.Turn, 5)},
	} {
		if validAssistantContext(ctx) {
			t.Fatal("unsafe context accepted")
		}
	}
}

func TestNewRepeatDefaultsAndCountsUseInclusiveCalendarDates(t *testing.T) {
	ctx := assistant.Context{Scope: "form", Ride: "Thursday ride", NextWeekdays: map[string]string{"4": "2026-11-05"}, Forms: []assistant.Form{{ID: "repeat", Mode: "create", Fields: actionValues(`{"name":"","day_of_week":"","starts_on":"","ends_on":"","start_time":"","timezone":"America/Toronto"}`)}}}
	p := assistant.Proposal{Message: "Review six Thursdays at 20:30", Changes: []assistant.Change{{Type: "form.update", Target: "repeat", Values: actionValues(`{"day_of_week":"4","start_time":"20:30","occurrences":6}`)}}}
	if !resolveRepeatDates(&p, ctx) || !validProposal(p, ctx) {
		t.Fatal("valid repeat was not resolved")
	}
	fields := p.Changes[0].Values
	if _, ok := fields["occurrences"]; ok {
		t.Fatal("AI-only count must be consumed before returning form values")
	}
	if string(fields["starts_on"]) != `"2026-11-05"` || string(fields["ends_on"]) != `"2026-12-10"` || string(fields["name"]) != `"Thursday ride"` {
		t.Fatalf("wrong six-date range: %s to %s", fields["starts_on"], fields["ends_on"])
	}
	// A supplied start date remains intact; first occurrence may follow it.
	p.Changes[0].Values = actionValues(`{"name":"Evening ride","day_of_week":"4","starts_on":"2026-10-27","start_time":"20:30","occurrences":6}`)
	if !resolveRepeatDates(&p, ctx) || string(p.Changes[0].Values["ends_on"]) != `"2026-12-03"` {
		t.Fatal("calendar range across DST is incorrect")
	}
	p.Changes[0].Values = actionValues(`{"name":"Evening ride","day_of_week":"4","starts_on":"2026-11-05","ends_on":"2026-12-17","start_time":"20:30","occurrences":6}`)
	if resolveRepeatDates(&p, ctx) {
		t.Fatal("contradictory count and end date accepted")
	}
	ctx.Forms[0].Mode = "edit"
	if resolveRepeatDates(&p, ctx) {
		t.Fatal("existing repeats must not acquire an implicit date range")
	}
}

func TestRouteAssistantOffersReadyEditsAndKnowsCircuitCounts(t *testing.T) {
	ctx := assistant.Context{Scope: "route", Route: &assistant.RouteContext{DistanceKM: 50, Circuits: []assistant.CircuitContext{{ID: "loop", Name: "Park loop", Laps: 5}}}}
	p := assistant.Proposal{Message: "Crimson line and return to the start.", Question: "Which circuit should use 10 laps?", Deferred: []string{"Circuit count needs a target."}, Changes: []assistant.Change{{Type: "route.style", Values: actionValues(`{"color":"#b91c1c"}`)}, {Type: "route.closeLoop", Values: actionValues(`{}`)}}}
	if !validAssistantContext(ctx) || !validProposal(p, ctx) {
		t.Fatal("independent ready edits must be reviewable while a question remains")
	}
	p.Question = ""
	p.Deferred = nil
	p.Changes = append(p.Changes, assistant.Change{Type: "circuit.laps", Target: "loop", Values: actionValues(`{"laps":10}`)})
	if !validProposal(p, ctx) {
		t.Fatal("known circuit count can accompany close-loop and style")
	}
	for _, invalid := range []string{`{"laps":0}`, `{"laps":51}`, `{"laps":2.5}`, `{"laps":null}`} {
		p.Changes[2].Values = actionValues(invalid)
		if validProposal(p, ctx) {
			t.Fatal("invalid lap count accepted")
		}
	}
	p.Changes[2].Values = actionValues(`{"laps":10}`)
	p.Changes[2].Target = "missing"
	if validProposal(p, ctx) {
		t.Fatal("unknown circuit must not be guessed")
	}
}

func TestAssistantPlaceChanges(t *testing.T) {
	ctx := assistant.Context{Scope: "route", Route: &assistant.RouteContext{DistanceKM: 50}}
	for _, tc := range []struct {
		values string
		kind   string
		valid  bool
	}{
		{`{"query":"Grain and Grit Hamilton"}`, "route.finishAt", true},
		{`{"query":"Dundas Valley entrance","atKm":20}`, "route.via", true},
		{`{"query":"Park","atKm":60}`, "route.via", false},
		{`{"query":"Cafe","longitude":-79.9}`, "route.finishAt", false},
		{`{"query":""}`, "route.via", false},
		{`{}`, "route.finishAt", false},
	} {
		p := assistant.Proposal{Message: "Review", Changes: []assistant.Change{{Type: tc.kind, Values: actionValues(tc.values)}}}
		if validProposal(p, ctx) != tc.valid {
			t.Fatalf("wrong validity: %s %s", tc.kind, tc.values)
		}
	}
	p := assistant.Proposal{Message: "Review", Changes: []assistant.Change{{Type: "route.finishAt", Values: actionValues(`{"query":"Cafe"}`)}, {Type: "route.closeLoop", Values: actionValues(`{}`)}}}
	if validProposal(p, ctx) {
		t.Fatal("contradictory shape edits accepted")
	}
	p.Changes[1] = assistant.Change{Type: "route.via", Values: actionValues(`{"query":"Park"}`)}
	if validProposal(p, ctx) {
		t.Fatal("multiple unresolved destinations accepted")
	}
}

func TestAssistantCanCloseNamedVariantsTogether(t *testing.T) {
	ctx := assistant.Context{Scope: "route", Route: &assistant.RouteContext{DistanceKM: 30, ActiveVariantID: "easy", Variants: []assistant.Entity{{ID: "easy", Name: "Less climbing"}, {ID: "hard", Name: "More climbing"}}}}
	p := assistant.Proposal{Message: "Return both options to their start", Changes: []assistant.Change{{Type: "route.closeLoop", Target: "easy", Values: actionValues(`{}`)}, {Type: "route.closeLoop", Target: "hard", Values: actionValues(`{}`)}}}
	if !validProposal(p, ctx) {
		t.Fatal("known variant loop closures rejected")
	}
	p.Changes[1].Target = "all"
	if validProposal(p, ctx) {
		t.Fatal("invented target accepted")
	}
	p.Changes[1].Target = "hard"
	p.Changes[1].Values = actionValues(`{"longitude":-79.9}`)
	if validProposal(p, ctx) {
		t.Fatal("model supplied geometry accepted")
	}
}

func TestAssistantTripPlanningIsExclusiveAndRequiresKnownStart(t *testing.T) {
	ctx := assistant.Context{Scope: "route", Route: &assistant.RouteContext{HasStart: true}}
	plan := assistant.Change{Type: "route.plan", Values: actionValues(`{"useCurrentStart":true,"distanceKm":50,"cafe":true,"preference":"less_climbing"}`)}
	p := assistant.Proposal{Message: "Review 50 km with coffee", Changes: []assistant.Change{plan}}
	if !validProposal(p, ctx) {
		t.Fatal("complete trip plan rejected")
	}
	ctx.Route.HasStart = false
	if validProposal(p, ctx) {
		t.Fatal("missing start silently accepted")
	}
	ctx.Route.HasStart = true
	p.Changes = append(p.Changes, assistant.Change{Type: "route.closeLoop", Values: actionValues(`{}`)})
	if validProposal(p, ctx) {
		t.Fatal("planning mixed with edits to existing route")
	}
}
