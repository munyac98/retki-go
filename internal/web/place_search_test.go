package web

import (
	"context"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/geocoding"
	"github.com/munyac98/retki-go/internal/rides"
)

func TestPlaceSearchChecksOwnershipAndRateStoreBeforeUpstream(t *testing.T) {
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
			h := authHandlers{rideService: store, placeSearch: geocoding.NewPhoton("http://127.0.0.1:1", nil)}
			r := httptest.NewRequest("POST", "/api/manage/rides/owned/places/search", strings.NewReader(`{"query":"Cafe Hamilton","longitude":-79.9,"latitude":43.25}`))
			route := chi.NewRouteContext()
			route.URLParams.Add("rideID", "owned")
			ctx := context.WithValue(r.Context(), chi.RouteCtxKey, route)
			if tc.signedIn {
				ctx = context.WithValue(ctx, userContextKey{}, auth.User{ID: "user"})
			}
			w := httptest.NewRecorder()
			h.searchRoutePlaces(w, r.WithContext(ctx))
			if w.Code != tc.want {
				t.Fatalf("status=%d want=%d", w.Code, tc.want)
			}
		})
	}
}
