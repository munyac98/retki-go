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
			r := httptest.NewRequest("POST", "/api/manage/rides/owned/assistant", strings.NewReader(`{"prompt":"Rename this ride","context":{"scope":"form","timezone":"America/Toronto","forms":[{"id":"ride","mode":"edit","fields":{"name":"Test"}}]}}`))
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
