package web

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/ratelimit"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

func TestRouteLimitsRejectBeforeDatabaseReadsOrDocumentProjection(t *testing.T) {
	for _, outage := range []bool{false, true} {
		for _, tc := range []struct {
			method, path, scope string
			signed              bool
		}{
			{"GET", "/r/" + testRoute.Slug, "route:read:ip", false},
			{"GET", "/r/" + testRoute.Slug + ".gpx", "route:download:ip", false},
			{"GET", "/routes/" + testRouteID + ".gpx", "route:download:user", true},
			{"POST", "/api/routes", "route:save:user", true},
			{"POST", "/api/routes", "route:guest-create:ip", false},
			{"POST", "/api/routes/" + testRouteID + "/publish", "route:publish:ip", false},
			{"PUT", "/api/routes/" + testRouteID, "route:save:user", true},
		} {
			t.Run(tc.method+tc.path+fmt.Sprint(outage), func(t *testing.T) {
				limiter := &rateLimitStub{deny: true}
				want := http.StatusTooManyRequests
				if outage {
					limiter.err = errors.New("Redis unavailable")
					want = http.StatusServiceUnavailable
				}
				handler := NewHandler(Dependencies{RateLimits: limiter, Auth: auth.NewService(authStoreStub{}, nil, auth.Config{}), Routes: routelib.NewService(panicRouteStore{}, nil)})
				w := serve(handler, tc.method, tc.path, "{malformed", tc.signed)
				if w.Code != want || len(limiter.calls) != 1 || limiter.calls[0] != tc.scope {
					t.Fatalf("status=%d calls=%v", w.Code, limiter.calls)
				}
				if !outage && w.Header().Get("Retry-After") != "5" {
					t.Fatal("missing retry time")
				}
				if w.Header().Get("Cache-Control") != "no-store" {
					t.Fatal("throttle response was cacheable")
				}
			})
		}
	}
}

// An unexpected database call panics, exposing a limit placed too late.
type panicRouteStore struct{ routelib.Store }

func TestGuestSaveUsesIPBudgetsBeforeValidation(t *testing.T) {
	limiter := &rateLimitStub{}
	handler := NewHandler(Dependencies{RateLimits: limiter, Auth: auth.NewService(authStoreStub{}, nil, auth.Config{}), Routes: routelib.NewService(panicRouteStore{}, nil)})
	w := serve(handler, "POST", "/api/routes", "{}", false)
	if w.Code != 422 || len(limiter.calls) != 2 || limiter.calls[0] != "route:guest-create:ip" || limiter.calls[1] != "route:save:ip" {
		t.Fatalf("status=%d calls=%v", w.Code, limiter.calls)
	}
}

func TestLoginEmailBudgetBlocksBeforeIssuingOrSendingCode(t *testing.T) {
	for _, tc := range []struct {
		name, email         string
		limiter             *rateLimitStub
		status, budgetCalls int
		retry               string
	}{
		{"global cap", "rider@example.test", &rateLimitStub{budgetDeny: true}, 503, 1, "3600"},
		{"budget outage", "rider@example.test", &rateLimitStub{budgetErr: errors.New("Redis unavailable")}, 503, 1, ""},
		{"client limit first", "rider@example.test", &rateLimitStub{deny: true}, 429, 0, "5"},
		{"invalid email does not spend budget", "bad-email", &rateLimitStub{}, 422, 0, ""},
	} {
		t.Run(tc.name, func(t *testing.T) {
			handler := NewHandler(Dependencies{RateLimits: tc.limiter, Auth: auth.NewService(authStoreStub{}, nil, auth.Config{}), Routes: routelib.NewService(panicRouteStore{}, nil)})
			r := httptest.NewRequest("POST", "/login", strings.NewReader(url.Values{"email": {tc.email}}.Encode()))
			r.Header.Set("Content-Type", "application/x-www-form-urlencoded")
			w := httptest.NewRecorder()
			handler.ServeHTTP(w, r)
			if w.Code != tc.status || tc.limiter.budgetCalls != tc.budgetCalls || w.Header().Get("Retry-After") != tc.retry {
				t.Fatalf("status=%d budget calls=%d retry=%q", w.Code, tc.limiter.budgetCalls, w.Header().Get("Retry-After"))
			}
		})
	}
}

func TestProtectedRoutesFailClosedWithoutLimiter(t *testing.T) {
	handler := NewHandler(Dependencies{Auth: auth.NewService(authStoreStub{}, nil, auth.Config{}), Routes: routelib.NewService(panicRouteStore{}, nil)})
	for _, tc := range []struct {
		method, path string
		signed       bool
	}{
		{"GET", "/r/" + testRoute.Slug, false}, {"POST", "/api/routes", true},
	} {
		if w := serve(handler, tc.method, tc.path, "{}", tc.signed); w.Code != 503 {
			t.Fatalf("%s: status=%d", tc.path, w.Code)
		}
	}
}

type loginIssueStore struct {
	auth.Store
	issued      int
	invalidated string
}

func (store *loginIssueStore) IssueLoginCode(context.Context, string, []byte, time.Time) (string, error) {
	store.issued++
	return "issued-code", nil
}

func (store *loginIssueStore) InvalidateLoginCode(_ context.Context, id string) error {
	store.invalidated = id
	return nil
}

type countingEmailSender struct {
	sent int
	err  error
}

func (sender *countingEmailSender) SendLoginCode(context.Context, string, string) error {
	sender.sent++
	return sender.err
}

func TestFailedEmailPreservesLoginFormAndLogsCause(t *testing.T) {
	store := &loginIssueStore{}
	sender := &countingEmailSender{err: errors.New("resend: sender domain is not verified")}
	var logs bytes.Buffer
	handler := NewHandler(Dependencies{Logger: slog.New(slog.NewJSONHandler(&logs, nil)), RateLimits: &rateLimitStub{}, Auth: auth.NewService(store, sender, auth.Config{}), Routes: routelib.NewService(panicRouteStore{}, nil)})
	request := httptest.NewRequest(http.MethodPost, "/login", strings.NewReader(url.Values{"email": {"Rider@example.test"}, "next": {"/routes/new"}}.Encode()))
	request.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, request)
	if response.Code != http.StatusServiceUnavailable || sender.sent != 1 || store.invalidated != "issued-code" {
		t.Fatalf("status=%d sent=%d invalidated=%q", response.Code, sender.sent, store.invalidated)
	}
	for _, expected := range []string{`value="rider@example.test"`, `value="/routes/new"`, `data-login-form`, `data-login-error`, `The sign-in email could not be sent`, `Continue without signing in`} {
		if !strings.Contains(response.Body.String(), expected) {
			t.Errorf("missing failure recovery: %s", expected)
		}
	}
	if strings.Contains(response.Body.String(), "Check your email") || strings.Contains(response.Body.String(), "sender domain is not verified") {
		t.Fatal("delivery failure claimed success or exposed provider configuration")
	}
	if !strings.Contains(logs.String(), `"msg":"request login code"`) || !strings.Contains(logs.String(), "sender domain is not verified") || !strings.Contains(logs.String(), `"request_id":`) {
		t.Fatalf("missing correlated provider failure: %s", logs.String())
	}
}
func TestLoginReservesConfiguredBudgetAndSendsNormally(t *testing.T) {
	store := &loginIssueStore{}
	sender := &countingEmailSender{}
	limiter := &rateLimitStub{}
	budget := ratelimit.Budget{Hourly: 7, Daily: 20}
	handler := NewHandler(Dependencies{RateLimits: limiter, LoginEmailBudget: budget, Auth: auth.NewService(store, sender, auth.Config{}), Routes: routelib.NewService(panicRouteStore{}, nil)})
	r := httptest.NewRequest("POST", "/login", strings.NewReader("email=rider%40example.test"))
	r.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	w := httptest.NewRecorder()
	handler.ServeHTTP(w, r)
	if w.Code != 200 || store.issued != 1 || sender.sent != 1 || limiter.budgetCalls != 1 || limiter.budget != budget {
		t.Fatalf("status=%d issued=%d sent=%d budget=%+v", w.Code, store.issued, sender.sent, limiter.budget)
	}
}
