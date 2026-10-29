package web

import (
	"context"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/assistant"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/rides"
)

func TestAssistantProposalsStayWithinTheirScope(t *testing.T) {
	day := 5
	repeat := &assistant.Repeat{Name: "Friday ride", DayOfWeek: &day, StartsOn: "2026-11-06", EndsOn: "2026-11-27", StartTime: "07:00", Timezone: "America/Toronto"}
	for _, test := range []struct {
		name, scope string
		proposal    assistant.Proposal
		valid       bool
	}{
		{"valid color", "route", assistant.Proposal{Action: "set_route_color", Message: "Green", Color: "#228b22"}, true},
		{"script color", "route", assistant.Proposal{Action: "set_route_color", Message: "Green", Color: "url(javascript:alert(1))"}, false},
		{"color on schedule", "schedule", assistant.Proposal{Action: "set_route_color", Message: "Green", Color: "#228b22"}, false},
		{"unknown operation", "route", assistant.Proposal{Action: "delete_route", Message: "Delete"}, false},
		{"valid repeat", "schedule", assistant.Proposal{Action: "create_repeat", Message: "Weekly Friday ride", Repeat: repeat}, true},
		{"repeat on map", "route", assistant.Proposal{Action: "create_repeat", Message: "Weekly", Repeat: repeat}, false},
		{"incomplete repeat", "schedule", assistant.Proposal{Action: "create_repeat", Message: "Weekly", Repeat: &assistant.Repeat{Name: "Missing details"}}, false},
		{"clarification", "schedule", assistant.Proposal{Action: "clarify", Message: "What time?"}, true},
	} {
		t.Run(test.name, func(t *testing.T) {
			if validProposal(&test.proposal, test.scope) != test.valid {
				t.Fatal("incorrect proposal validation")
			}
		})
	}
	bad := *repeat
	bad.EndsOn = "2026-01-01"
	if validProposal(&assistant.Proposal{Action: "create_repeat", Message: "Bad dates", Repeat: &bad}, "schedule") {
		t.Fatal("reversed date range accepted")
	}
	bad = *repeat
	bad.Timezone = "Not/AZone"
	if validProposal(&assistant.Proposal{Action: "create_repeat", Message: "Bad timezone", Repeat: &bad}, "schedule") {
		t.Fatal("invalid timezone accepted")
	}
}

type assistantOwnerStore struct{ rides.Store }

func (assistantOwnerStore) GetForUser(context.Context, string, string, bool) (rides.Ride, error) {
	return rides.Ride{ID: "owned", Name: "Test"}, nil
}

func TestAssistantRequiresOwnershipAndAvailableRateLimits(t *testing.T) {
	for _, item := range []struct {
		name            string
		signedIn, owner bool
		want            int
	}{
		{"anonymous", false, false, 401}, {"another owner", true, false, 404}, {"rate store missing", true, true, 503},
	} {
		t.Run(item.name, func(t *testing.T) {
			store := rides.NewService(forbiddenBuilderRideStore{})
			if item.owner {
				store = rides.NewService(assistantOwnerStore{})
			}
			h := authHandlers{rideService: store, assistant: assistant.New("test-only", "test-model", nil)}
			r := httptest.NewRequest("POST", "/api/manage/rides/owned/assistant", strings.NewReader(`{"prompt":"make green","scope":"route","timezone":"America/Toronto"}`))
			route := chi.NewRouteContext()
			route.URLParams.Add("rideID", "owned")
			ctx := context.WithValue(r.Context(), chi.RouteCtxKey, route)
			if item.signedIn {
				ctx = context.WithValue(ctx, userContextKey{}, auth.User{ID: "user"})
			}
			w := httptest.NewRecorder()
			h.proposeAction(w, r.WithContext(ctx))
			if w.Code != item.want {
				t.Fatalf("status %d, want %d", w.Code, item.want)
			}
		})
	}
}
