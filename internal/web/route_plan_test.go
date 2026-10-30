package web

import (
	"context"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/rides"
	"github.com/munyac98/retki-go/internal/routes"
)

func TestRidePlanningChecksOwnershipAndRateStoreBeforeUpstream(t *testing.T) {
	for _, tc := range []struct {
		name            string
		signedIn, owner bool
		want            int
	}{
		{"anonymous", false, false, 401}, {"foreign ride", true, false, 404}, {"missing limiter", true, true, 503},
	} {
		t.Run(tc.name, func(t *testing.T) {
			store := rides.NewService(forbiddenBuilderRideStore{})
			if tc.owner {
				store = rides.NewService(assistantOwnerStore{})
			}
			h := authHandlers{rideService: store, routePlanner: routes.NewRoundTripPlanner(nil, nil)}
			r := httptest.NewRequest("POST", "/api/manage/rides/owned/routes/plan", strings.NewReader(`{"start":{"lng":-79.9,"lat":43.25},"distanceKm":50,"rideType":"road","heading":0}`))
			route := chi.NewRouteContext()
			route.URLParams.Add("rideID", "owned")
			ctx := context.WithValue(r.Context(), chi.RouteCtxKey, route)
			if tc.signedIn {
				ctx = context.WithValue(ctx, userContextKey{}, auth.User{ID: "user"})
			}
			w := httptest.NewRecorder()
			h.planRoute(w, r.WithContext(ctx))
			if w.Code != tc.want {
				t.Fatalf("status=%d want=%d", w.Code, tc.want)
			}
		})
	}
}
