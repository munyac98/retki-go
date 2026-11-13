package web

import (
	"context"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/munyac98/retki-go/internal/auth"
)

func TestStravaHandlersRequireSignedInUser(t *testing.T) {
	h := authHandlers{logger: slog.New(slog.NewTextHandler(io.Discard, nil))}
	for _, handler := range []http.HandlerFunc{h.connectionsPage, h.stravaConnect, h.stravaCallback, h.stravaRefresh, h.stravaDisconnect} {
		request := httptest.NewRequest(http.MethodGet, stravaCallbackPath+"?code=secret-code&state=secret-state", nil)
		response := httptest.NewRecorder()
		handler(response, request)
		if response.Code != http.StatusSeeOther {
			t.Fatalf("status=%d", response.Code)
		}
		if strings.Contains(response.Header().Get("Location"), "secret-") {
			t.Fatal("OAuth credentials leaked into login redirect")
		}
	}
}
func TestStravaCallbackRejectsMissingBrowserState(t *testing.T) {
	h := authHandlers{logger: slog.New(slog.NewTextHandler(io.Discard, nil))}
	request := httptest.NewRequest(http.MethodGet, stravaCallbackPath+"?code=secret-code&state=state", nil)
	request = request.WithContext(context.WithValue(request.Context(), userContextKey{}, auth.User{ID: "test-user"}))
	response := httptest.NewRecorder()
	h.stravaCallback(response, request)
	if response.Code != http.StatusBadRequest {
		t.Fatalf("status=%d", response.Code)
	}
	if response.Header().Get("Cache-Control") != "no-store" || response.Header().Get("Referrer-Policy") != "no-referrer" {
		t.Fatal("OAuth response not protected from caching/referral")
	}
	if strings.Contains(response.Body.String(), "secret-code") {
		t.Fatal("OAuth code leaked into rendered HTML")
	}
	for _, cookie := range response.Result().Cookies() {
		if cookie.Name == stravaStateCookie && (cookie.MaxAge != -1 || !cookie.HttpOnly) {
			t.Fatal("state cookie was not cleared safely")
		}
	}
}

func TestStravaStateRequiresMatchingBrowserCookie(t *testing.T) {
	for _, tc := range []struct {
		cookie *http.Cookie
		state  string
		valid  bool
	}{
		{nil, "state", false}, {&http.Cookie{Value: "state"}, "", false},
		{&http.Cookie{Value: "different"}, "state", false}, {&http.Cookie{Value: "state"}, "state", true},
	} {
		if got := stravaStateMatches(tc.cookie, tc.state); got != tc.valid {
			t.Errorf("browser state match=%t, want %t", got, tc.valid)
		}
	}
}
