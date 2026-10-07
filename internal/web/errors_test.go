package web

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/places"
	"github.com/munyac98/retki-go/internal/rides"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

// Embedded interfaces leave unused store methods unimplemented; calling one fails the test with a panic.
type authStoreStub struct{ auth.Store }
type routeStoreStub struct{ routelib.Store }
type placeStoreStub struct{ places.Store }

func (placeStoreStub) ListPublic(context.Context, places.Filter) (places.Page, error) {
	return places.Page{}, nil
}

type rideStoreStub struct {
	rides.Store
	publicErr error
}

func (stub rideStoreStub) GetPublicBySlug(context.Context, string, string, bool) (rides.PublicRide, error) {
	return rides.PublicRide{}, stub.publicErr
}

func (stub rideStoreStub) ListPublic(context.Context, rides.PublicFilter) ([]rides.PublicRide, error) {
	return nil, nil
}

func errorPageHandler(rideErr error) http.Handler {
	return NewHandler(Dependencies{
		Logger: slog.New(slog.NewTextHandler(io.Discard, nil)),
		Auth:   auth.NewService(authStoreStub{}, nil, auth.Config{}),
		Rides:  rides.NewService(rideStoreStub{publicErr: rideErr}),
		Routes: routelib.NewService(routeStoreStub{}, nil),
		Places: places.NewService(placeStoreStub{}),
	})
}

func TestErrorPagesUseStyledLayout(t *testing.T) {
	tests := []struct {
		name    string
		rideErr error
		path    string
		status  int
		want    []string
	}{
		{
			name:    "missing ride",
			rideErr: rides.ErrForbidden,
			path:    "/group-rides/missing-ride",
			status:  http.StatusNotFound,
			want:    []string{"Page not found", notFoundMessage, `href="/discover"`, `class="site-header"`},
		},
		{
			name:   "unknown page",
			path:   "/no-such-page",
			status: http.StatusNotFound,
			want:   []string{"Page not found", `class="site-header"`},
		},
		{
			name:   "invalid link",
			path:   "/calendar?week=not-a-date",
			status: http.StatusBadRequest,
			want:   []string{"This link isn&#39;t valid", "That week couldn&#39;t be found. Check the date in the link.", `href="/discover"`},
		},
		{
			name:   "invalid day filter",
			path:   "/?day=9",
			status: http.StatusBadRequest,
			want:   []string{"This link isn&#39;t valid"},
		},
		{
			name:    "load failure",
			rideErr: errors.New("database unavailable"),
			path:    "/group-rides/breakfast-club",
			status:  http.StatusServiceUnavailable,
			want:    []string{"Something went wrong", "The ride could not be loaded.", `href="/discover"`},
		},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			response := httptest.NewRecorder()
			errorPageHandler(test.rideErr).ServeHTTP(response, httptest.NewRequest(http.MethodGet, test.path, nil))

			if response.Code != test.status {
				t.Fatalf("status = %d, want %d", response.Code, test.status)
			}
			if contentType := response.Header().Get("Content-Type"); !strings.HasPrefix(contentType, "text/html") {
				t.Fatalf("Content-Type = %q, want text/html", contentType)
			}
			body := response.Body.String()
			for _, want := range test.want {
				if !strings.Contains(body, want) {
					t.Errorf("body does not contain %q", want)
				}
			}
		})
	}
}
