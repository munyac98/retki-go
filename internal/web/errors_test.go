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
	"time"

	"github.com/munyac98/retki-go/internal/auth"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

const (
	testRouteID = "6f1c2a8e-3b4d-4e5f-8a9b-0c1d2e3f4a5b"
	testSession = "test-session"
)

// Embedded interfaces leave unused store methods unimplemented; calling one fails the test with a panic.
type authStoreStub struct{ auth.Store }

// Any session cookie resolves to the same signed-in test user.
func (authStoreStub) UserForSession(context.Context, []byte, time.Time) (auth.User, error) {
	return auth.User{ID: "user-1", Email: "rider@example.test"}, nil
}

type routeStoreStub struct {
	routelib.Store
	err error
}

var testRoute = func() routelib.SavedRoute {
	published := time.Date(2026, 11, 1, 0, 0, 0, 0, time.UTC)
	return routelib.SavedRoute{
		ID: testRouteID, Name: "Harbour loop", RideType: "road", Revision: 1, DistanceM: 1200,
		Geometry: []byte(`[[-79.87,43.25],[-79.85,43.26]]`), Slug: "harbour-loop-abc234", PublishedAt: &published, PublicURL: "/r/harbour-loop-abc234",
	}
}()

func (stub routeStoreStub) Get(context.Context, routelib.Owner, string) (routelib.SavedRoute, error) {
	return testRoute, stub.err
}

func (stub routeStoreStub) GetPublicBySlug(_ context.Context, slug string) (routelib.SavedRoute, error) {
	if stub.err != nil || slug != testRoute.Slug {
		return routelib.SavedRoute{}, errors.Join(routelib.ErrForbidden, stub.err)
	}
	return testRoute, nil
}

func testHandler(routeErr error) http.Handler {
	return NewHandler(Dependencies{RateLimits: &rateLimitStub{},
		Logger:            slog.New(slog.NewTextHandler(io.Discard, nil)),
		Auth:              auth.NewService(authStoreStub{}, nil, auth.Config{}),
		Routes:            routelib.NewService(routeStoreStub{err: routeErr}, nil),
		MapboxPublicToken: "pk.test",
	})
}

func TestErrorPagesUseStyledLayout(t *testing.T) {
	tests := []struct {
		name     string
		path     string
		signedIn bool
		routeErr error
		status   int
		want     []string
	}{
		{name: "unknown public route", path: "/r/missing-route", status: http.StatusNotFound, want: []string{"Page not found", notFoundMessage, "Draw a new route", `class="lost-route"`}},
		{name: "unknown page", path: "/no-such-page", status: http.StatusNotFound, want: []string{"Page not found", `class="lost-route"`}},
		{name: "malformed route id", path: "/routes/not-a-uuid", signedIn: true, status: http.StatusNotFound, want: []string{"Page not found", "Back to your routes"}},
		{name: "other owner's route", path: "/routes/" + testRouteID, signedIn: true, routeErr: routelib.ErrForbidden, status: http.StatusNotFound, want: []string{"Page not found"}},
		{name: "store failure", path: "/routes/" + testRouteID, signedIn: true, routeErr: errors.New("database down"), status: http.StatusServiceUnavailable, want: []string{"Something went wrong", "The route could not be loaded."}},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodGet, test.path, nil)
			if test.signedIn {
				request.AddCookie(&http.Cookie{Name: sessionCookieName, Value: testSession})
			}
			response := httptest.NewRecorder()
			testHandler(test.routeErr).ServeHTTP(response, request)
			if response.Code != test.status {
				t.Fatalf("status = %d, want %d", response.Code, test.status)
			}
			if contentType := response.Header().Get("Content-Type"); !strings.HasPrefix(contentType, "text/html") {
				t.Fatalf("Content-Type = %q, want text/html", contentType)
			}
			body := response.Body.String()
			if test.status == http.StatusNotFound {
				for _, unwanted := range []string{"<header", "<footer", `class="management-sidebar"`} {
					if strings.Contains(body, unwanted) {
						t.Errorf("404 should omit site chrome: found %q", unwanted)
					}
				}
				for _, required := range []string{`name="robots" content="noindex"`, `href="/"`, `href="/routes"`, "No route.", "Coffee?", "/assets/lost-route.css"} {
					if !strings.Contains(body, required) {
						t.Errorf("404 missing %q", required)
					}
				}
			}

			for _, want := range test.want {
				if !strings.Contains(body, want) {
					t.Errorf("body does not contain %q", want)
				}
			}
		})
	}
}
