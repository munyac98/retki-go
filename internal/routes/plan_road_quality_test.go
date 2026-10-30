package routes

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"testing"
)

func TestRoadPlanningRejectsKnownAccessAndSurfaceProblems(t *testing.T) {
	for _, tc := range []struct {
		tags string
		bad  bool
	}{
		{"highway=residential surface=asphalt", false},
		{"highway=cycleway bicycle=designated", false},
		{"highway=path surface=asphalt bicycle=yes", false},
		{"highway=footway surface=asphalt bicycle=designated", false},
		{"highway=service access=private bicycle=yes", false},
		{"highway=residential", false}, // Unknown surface is not a paved-road claim.
		{"highway=steps bicycle=yes", true},
		{"highway=path", false},
		{"highway=track surface=gravel bicycle=yes", true},
		{"highway=cycleway surface=ground", true},
		{"highway=footway", true},
		{"highway=residential bicycle=dismount", true},
		{"highway=service access=private", true},
		{"highway=service bicycle=no", true},
		{"highway=motorway bicycle=yes", true},
		{"highway=residential smoothness=impassable", true},
		{"highway=residential oneway=yes", false},
		{"highway=residential oneway=yes reversedirection=yes", true},
		{"highway=residential oneway=yes reversedirection=yes oneway:bicycle=no", false},
		{"highway=residential oneway=yes reversedirection=yes cycleway=opposite_lane", false},
		{"highway=residential oneway=-1", true},
	} {
		if got := unsuitableRoadTags([][]string{{"WayTags"}, {tc.tags}}); got != tc.bad {
			t.Errorf("tags=%q rejected=%v want=%v", tc.tags, got, tc.bad)
		}
	}
	if !unsuitableRoadTags([][]string{{"WayTags", "NodeTags"}, {"highway=residential", "barrier=gate bicycle=no"}}) {
		t.Fatal("a known cycling restriction at a gate was ignored")
	}
	if unsuitableRoadTags([][]string{{"WayTags", "Distance"}, {"highway=path", "9"}}) || !unsuitableRoadTags([][]string{{"WayTags", "Distance"}, {"highway=path", "500"}}) {
		t.Fatal("short connectors and long unconfirmed trails must be treated differently")
	}
}

func TestRoadPlanChecksApplyToNativeLoopsAndStopRouting(t *testing.T) {
	calls := 0
	client := &http.Client{Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
		calls++
		q := r.URL.Query()
		for _, key := range []string{"allow_steps", "allow_ferries"} {
			if q.Get("profile:"+key) != "0" {
				t.Fatalf("%s was enabled", key)
			}
		}
		if q.Get("profile:consider_town") != "1" || q.Get("profile:consider_traffic") != "0.5" {
			t.Fatal("road preferences were not applied")
		}
		return response(200, `{"features":[{"properties":{"messages":[["WayTags"],["highway=footway bicycle=dismount"]]},"geometry":{"coordinates":[[-79.9,43.25],[-79.89,43.25]]}}]}`, nil), nil
	})}
	router := NewBRouter("https://router.example/", client)
	input, _ := loopPlanFixture()
	_, err := router.RoundTripPreferred(context.Background(), *input.Start, 2000, 20, "road", "balanced", false)
	if !errors.Is(err, ErrNoRoute) {
		t.Fatal("walking-only loop accepted")
	}
	_, err = router.SnapPreferred(context.Background(), []Point{*input.Start}, "road", "balanced", false)
	if !errors.Is(err, ErrNoRoute) || calls != 2 {
		t.Fatal("stop routing bypassed road checks or retried the rejected route")
	}
}

type rejectedRoadSeed struct {
	loopFixture
	seedCalls int
}

func (f *rejectedRoadSeed) SnapPreferred(context.Context, []Point, string, string, bool) (SnappedRoute, error) {
	f.seedCalls++
	return SnappedRoute{}, ErrNoRoute
}

func TestSavedRoadSeedsMustPassRoadChecksWithoutExceedingCallBudget(t *testing.T) {
	input, route := loopPlanFixture()
	engine := &rejectedRoadSeed{loopFixture: loopFixture{routes: []SnappedRoute{route}}}
	got, err := NewRoundTripPlanner(engine, nil).PlanWithSources(context.Background(), input, []PlanSource{{Route: route, Name: "Unrideable seed"}, {Route: route, Name: "Another bad seed"}})
	if err != nil || len(got) != 1 || got[0].SourceName != "" || engine.seedCalls != 2 || engine.calls != 2 {
		t.Fatalf("unchecked seed or excessive calls: candidates=%+v error=%v seedCalls=%d loopCalls=%d", got, err, engine.seedCalls, engine.calls)
	}
}

func TestStrictPlanningProfileIsUploadedOnceAndReused(t *testing.T) {
	uploads, routes := 0, 0
	client := &http.Client{Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
		if r.Method == http.MethodPost {
			uploads++
			if r.URL.Path != "/brouter/profile" {
				t.Fatal("profile sent to the wrong endpoint")
			}
			return response(200, `{"profileid":"custom_123456"}`, nil), nil
		}
		routes++
		if r.URL.Query().Get("profile") != "custom_123456" {
			t.Fatal("planning bypassed the strict profile")
		}
		return response(200, `{"features":[{"geometry":{"coordinates":[[-79.9,43.25],[-79.89,43.25]]}}]}`, nil), nil
	})}
	router := NewPlanningBRouter("https://router.example/brouter", client)
	input, _ := loopPlanFixture()
	for i := 0; i < 2; i++ {
		if _, err := router.RoundTripPreferred(context.Background(), *input.Start, 2000, 20, "road", "quiet", false); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := router.Snap(context.Background(), []Point{*input.Start}, "road"); err != nil {
		t.Fatal("editing a planned road route lost its routing profile")
	}
	if uploads != 1 || routes != 3 {
		t.Fatalf("uploads=%d routes=%d", uploads, routes)
	}
}

func TestStrictProfileFailureBacksOffWithoutUnsafeFallback(t *testing.T) {
	for _, body := range []string{`{"profileid":"../../other"}`, `{"profileid":"custom_123","error":"provider detail"}`} {
		calls := 0
		client := &http.Client{Transport: roundTripFunc(func(*http.Request) (*http.Response, error) {
			calls++
			return response(200, body, nil), nil
		})}
		router := NewPlanningBRouter("https://router.example/brouter", client)
		for i := 0; i < 2; i++ {
			_, err := router.planningRoadProfile(context.Background())
			if !errors.Is(err, ErrUnavailable) || strings.Contains(err.Error(), "provider detail") {
				t.Fatal("unsafe profile response accepted or exposed")
			}
		}
		if calls != 1 {
			t.Fatal("profile failure caused repeated uploads")
		}
	}
}

func TestExpiredRoutingProfileIsReplacedWithoutUploadLoop(t *testing.T) {
	for _, recover := range []bool{false, true} {
		uploads, requests := 0, 0
		client := &http.Client{Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			if r.Method == http.MethodPost {
				uploads++
				id := "custom_first"
				if uploads == 2 {
					id = "custom_replacement"
				}
				return response(200, `{"profileid":"`+id+`"}`, nil), nil
			}
			requests++
			if recover && requests > 1 {
				return response(200, `{"features":[{"geometry":{"coordinates":[[-79.9,43.25],[-79.89,43.25]]}}]}`, nil), nil
			}
			return response(400, "profile file not found: private-provider-detail", nil), nil
		})}
		router := NewPlanningBRouter("https://router.example/brouter", client)
		input, _ := loopPlanFixture()
		for i := 0; i < 4; i++ {
			_, err := router.SnapPreferred(context.Background(), []Point{*input.Start}, "road", "balanced", false)
			if recover && i > 0 {
				if err != nil {
					t.Fatal("replacement profile did not restore routing")
				}
			} else if !errors.Is(err, ErrUnavailable) || strings.Contains(err.Error(), "private-provider-detail") {
				t.Fatal("missing profile reported as an impossible route or leaked provider details")
			}
		}
		wantRequests := 2
		if recover {
			wantRequests = 4
		}
		if uploads != 2 || requests != wantRequests {
			t.Fatalf("recover=%v uploads=%d requests=%d", recover, uploads, requests)
		}
	}
}

func TestCancellingProfileSetupDoesNotBlockTheNextPlan(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	calls := 0
	client := &http.Client{Transport: roundTripFunc(func(*http.Request) (*http.Response, error) {
		calls++
		if calls == 1 {
			cancel()
			return nil, context.Canceled
		}
		return response(200, `{"profileid":"custom_after_cancel"}`, nil), nil
	})}
	router := NewPlanningBRouter("https://router.example/brouter", client)
	if _, err := router.planningRoadProfile(ctx); !errors.Is(err, ErrUnavailable) {
		t.Fatal("cancelled setup should fail")
	}
	id, err := router.planningRoadProfile(context.Background())
	if err != nil || id != "custom_after_cancel" || calls != 2 {
		t.Fatal("a cancelled preview activated provider failure backoff")
	}
}

func TestElevationAndQuietPreferencesReachLoopsAndStopDetours(t *testing.T) {
	for _, tc := range []struct{ preference, cost, cutoff, elevation string }{
		{"less_climbing", "100", "0.5", "1"}, {"more_climbing", "0", "", "0"},
	} {
		t.Run(tc.preference, func(t *testing.T) {
			calls := 0
			router := NewPlanningBRouter("https://router.example/", &http.Client{Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
				if r.Method == http.MethodPost {
					return response(200, `{"profileid":"custom_preferences"}`, nil), nil
				}
				calls++
				q := r.URL.Query()
				if q.Get("profile") != "custom_preferences" || q.Get("profile:consider_traffic") != "1" || q.Get("profile:uphillcost") != tc.cost || q.Get("profile:uphillcutoff") != tc.cutoff || q.Get("profile:consider_elevation") != tc.elevation || q.Get("profile:allow_steps") != "0" {
					t.Fatalf("lost routing preferences: %v", q)
				}
				return response(200, `{"features":[{"properties":{"messages":[["WayTags"],["highway=footway bicycle=dismount"]]},"geometry":{"coordinates":[[-79.9,43.25],[-79.89,43.25]]}}]}`, nil), nil
			})})
			input, _ := loopPlanFixture()
			input.Preference, input.QuietRoads = tc.preference, true
			planner := NewRoundTripPlanner(router, nil)
			_, err := planner.roundTrip(context.Background(), *input.Start, 2000, 20, input.RideType, input.Preference, input.QuietRoads)
			if !errors.Is(err, ErrNoRoute) {
				t.Fatal("unsuitable loop accepted")
			}
			_, err = planner.routeVia(context.Background(), []Point{*input.Start}, input)
			if !errors.Is(err, ErrNoRoute) || calls != 2 {
				t.Fatal("detour lost access checks or exceeded call budget")
			}
		})
	}
}
