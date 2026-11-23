package web

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/features"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

type readinessStub struct {
	err error
}

func (stub readinessStub) Ping(context.Context) error {
	return stub.err
}

func TestHealthEndpoints(t *testing.T) {
	handler := NewHandler(Dependencies{
		Logger:             slog.New(slog.NewTextHandler(io.Discard, nil)),
		Release:            "test-release",
		Readiness:          readinessStub{},
		RateLimitReadiness: readinessStub{},
	})

	for _, path := range []string{"/api/health", "/api/ready"} {
		t.Run(path, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodGet, path, nil)
			response := httptest.NewRecorder()

			handler.ServeHTTP(response, request)

			if response.Code != http.StatusOK {
				t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
			}
			if response.Header().Get("Cache-Control") != "no-store" {
				t.Fatalf("Cache-Control = %q, want no-store", response.Header().Get("Cache-Control"))
			}
			if response.Header().Get("X-Content-Type-Options") != "nosniff" {
				t.Fatalf("X-Content-Type-Options = %q, want nosniff", response.Header().Get("X-Content-Type-Options"))
			}

			var body healthResponse
			if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
				t.Fatalf("decode response: %v", err)
			}
			if !body.OK || body.Release != "test-release" {
				t.Fatalf("body = %#v, want ok response with release", body)
			}
		})
	}
}

func TestReadinessReportsUnavailableDependency(t *testing.T) {
	handler := NewHandler(Dependencies{
		Logger:             slog.New(slog.NewTextHandler(io.Discard, nil)),
		Release:            "test-release",
		Readiness:          readinessStub{err: context.DeadlineExceeded},
		RateLimitReadiness: readinessStub{},
	})
	request := httptest.NewRequest(http.MethodGet, "/api/ready", nil)
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, request)

	if response.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusServiceUnavailable)
	}

	var body readinessResponse
	if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if body.OK || body.Checks["database"] != "unavailable" {
		t.Fatalf("body = %#v, want unavailable database", body)
	}
}

func TestReadinessRejectsUnavailableRateLimitStore(t *testing.T) {
	handler := NewHandler(Dependencies{
		Logger:             slog.New(slog.NewTextHandler(io.Discard, nil)),
		Release:            "test-release",
		Readiness:          readinessStub{},
		RateLimitReadiness: readinessStub{err: context.DeadlineExceeded},
	})
	request := httptest.NewRequest(http.MethodGet, "/api/ready", nil)
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, request)

	if response.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusServiceUnavailable)
	}
	var body readinessResponse
	if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if body.OK || body.Checks["rateLimitStore"] != "unavailable" {
		t.Fatalf("body = %#v, want unavailable rate-limit store", body)
	}
}

func TestSecurityHeadersAndCrossSitePostProtection(t *testing.T) {
	handler := NewHandler(Dependencies{Logger: slog.New(slog.NewTextHandler(io.Discard, nil))})
	request := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, request)

	if response.Header().Get("Content-Security-Policy") == "" || response.Header().Get("X-Frame-Options") != "DENY" {
		t.Fatalf("security headers were not applied: %#v", response.Header())
	}

	policy := response.Header().Get("Content-Security-Policy")
	for _, directive := range []string{"frame-src https://www.youtube-nocookie.com;", "https://www.youtube.com https://s.ytimg.com"} {
		if !strings.Contains(policy, directive) {
			t.Fatalf("CSP does not permit the optional YouTube player: %q", policy)
		}
	}

	request = httptest.NewRequest(http.MethodPost, "/login", nil)
	request.Header.Set("Sec-Fetch-Site", "cross-site")
	response = httptest.NewRecorder()
	handler.ServeHTTP(response, request)
	if response.Code != http.StatusForbidden {
		t.Fatalf("cross-site POST status = %d, want %d", response.Code, http.StatusForbidden)
	}
}

func TestRoutePagesUseServerFeatureFlags(t *testing.T) {
	for _, flags := range []features.Flags{{}, {Crits: true}, {Sections: true}, {Crits: true, Sections: true}, {MemeMusic: true}, {MemeMode: true}} {
		want, _ := json.Marshal(flags)
		handler := NewHandler(Dependencies{RateLimits: &rateLimitStub{},
			Features: flags, Logger: slog.New(slog.NewTextHandler(io.Discard, nil)),
			Auth:   auth.NewService(authStoreStub{}, nil, auth.Config{}),
			Routes: routelib.NewService(routeStoreStub{}, nil), MapboxPublicToken: "pk.test",
		})
		for _, path := range []string{"/", "/r/" + testRoute.Slug} {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, path+"?FEATURE_CRITS_ENABLED=true&FEATURE_ROUTE_SECTIONS_ENABLED=true&FEATURE_MEME_MUSIC_ENABLED=true&FEATURE_MEME_MODE_ENABLED=true", nil))
			if strings.HasPrefix(path, "/r/") && strings.Contains(response.Body.String(), `id="public-route-pace-comparison"`) != flags.MemeMode {
				t.Fatal("Public comparison host must follow only the server meme mode flag")
			}
			if response.Code != http.StatusOK || !strings.Contains(response.Body.String(), string(want)) {
				t.Fatalf("%s status=%d, expected server feature flags %s", path, response.Code, want)
			}
		}
	}
}

func TestReadinessRequiresBothStoresWithoutFailingLiveness(t *testing.T) {
	for _, test := range []struct {
		name            string
		database, redis ReadinessChecker
	}{
		{name: "missing database", redis: readinessStub{}},
		{name: "missing Redis", database: readinessStub{}},
		{name: "Redis outage", database: readinessStub{}, redis: readinessStub{err: context.DeadlineExceeded}},
		{name: "database outage", database: readinessStub{err: context.DeadlineExceeded}, redis: readinessStub{}},
	} {
		t.Run(test.name, func(t *testing.T) {
			handler := NewHandler(Dependencies{Readiness: test.database, RateLimitReadiness: test.redis})
			for _, path := range []string{"/api/health", "/api/ready"} {
				response := serve(handler, http.MethodGet, path, "", false)
				want := http.StatusServiceUnavailable
				if path == "/api/health" {
					want = http.StatusOK
				}
				if response.Code != want {
					t.Fatalf("%s status=%d want=%d", path, response.Code, want)
				}
				var body healthResponse
				if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
					t.Fatal(err)
				}
				if body.OK != (path == "/api/health") {
					t.Fatalf("%s ok=%v", path, body.OK)
				}
			}
		})
	}
}

type countingSessionStore struct {
	auth.Store
	lookups *atomic.Int32
}

func (store countingSessionStore) UserForSession(context.Context, []byte, time.Time) (auth.User, error) {
	store.lookups.Add(1)
	return auth.User{ID: "user-1", Email: "rider@example.test"}, nil
}

// Browsers send the session cookie with every same-origin request. Static files
// and probes must not turn each of those into a database round trip.
func TestStaticAndProbeRequestsSkipSessionLookup(t *testing.T) {
	var lookups atomic.Int32
	handler := NewHandler(Dependencies{
		Logger:             slog.New(slog.NewTextHandler(io.Discard, nil)),
		Readiness:          readinessStub{},
		RateLimitReadiness: readinessStub{},
		RateLimits:         &rateLimitStub{},
		Auth:               auth.NewService(countingSessionStore{lookups: &lookups}, nil, auth.Config{}),
		Routes:             routelib.NewService(routeStoreStub{}, nil),
	})
	for _, path := range []string{"/assets/app.css", "/api/health", "/api/ready"} {
		request := httptest.NewRequest(http.MethodGet, path, nil)
		request.AddCookie(&http.Cookie{Name: sessionCookieName, Value: testSession})
		response := httptest.NewRecorder()
		handler.ServeHTTP(response, request)
		if response.Code != http.StatusOK {
			t.Fatalf("%s status = %d", path, response.Code)
		}
	}
	if got := lookups.Load(); got != 0 {
		t.Fatalf("session lookups for static/probe requests = %d, want 0", got)
	}

	request := httptest.NewRequest(http.MethodGet, "/", nil)
	request.AddCookie(&http.Cookie{Name: sessionCookieName, Value: testSession})
	handler.ServeHTTP(httptest.NewRecorder(), request)
	if got := lookups.Load(); got != 1 {
		t.Fatalf("session lookups for a page = %d, want 1", got)
	}
}

// A missing route is a 404; a store outage must be logged and reported, not
// disguised as a missing thumbnail.
func TestRoutePreviewSeparatesMissingRoutesFromOutages(t *testing.T) {
	for _, test := range []struct {
		err    error
		status int
	}{
		{nil, http.StatusOK},
		{routelib.ErrForbidden, http.StatusNotFound},
		{errors.New("database down"), http.StatusServiceUnavailable},
	} {
		request := httptest.NewRequest(http.MethodGet, "/routes/"+testRouteID+"/preview.svg", nil)
		request.AddCookie(&http.Cookie{Name: sessionCookieName, Value: testSession})
		response := httptest.NewRecorder()
		testHandler(test.err).ServeHTTP(response, request)
		if response.Code != test.status {
			t.Errorf("store error %v: status = %d, want %d", test.err, response.Code, test.status)
		}
	}
}
