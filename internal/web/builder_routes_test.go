package web

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/rides"
)

type forbiddenBuilderRideStore struct{ rides.Store }

func (forbiddenBuilderRideStore) GetForUser(context.Context, string, string, bool) (rides.Ride, error) {
	return rides.Ride{}, rides.ErrForbidden
}

func TestBuilderRoutesRejectsUnauthorizedAccessBeforeReadingOrWritingRoutes(t *testing.T) {
	for _, method := range []string{http.MethodGet, http.MethodPost, http.MethodPut} {
		for _, signedIn := range []bool{false, true} {
			request := httptest.NewRequest(method, "/api/manage/rides/private/routes", nil)
			want := http.StatusUnauthorized
			if signedIn {
				request = request.WithContext(context.WithValue(request.Context(), userContextKey{}, auth.User{ID: "outsider"}))
				want = http.StatusNotFound
			}
			handlers := authHandlers{rideService: rides.NewService(forbiddenBuilderRideStore{})}
			response := httptest.NewRecorder()
			handlers.builderRoutes(response, request)
			if response.Code != want {
				t.Fatalf("%s signedIn=%v: status %d, want %d", method, signedIn, response.Code, want)
			}
			if response.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("private route response must not be cached")
			}
		}
	}
}
