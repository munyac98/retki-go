package web

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"

	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/dbtest"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

func TestGuestCookieSecurityAndValidation(t *testing.T) {
	h := authHandlers{secureCookies: true}
	req := httptest.NewRequest("GET", "/", nil)
	w := httptest.NewRecorder()
	hash, err := h.ensureGuestCookie(w, req)
	if err != nil {
		t.Fatal(err)
	}
	cookies := w.Result().Cookies()
	if len(cookies) != 1 {
		t.Fatal("missing guest cookie")
	}
	cookie := cookies[0]
	if !cookie.Secure || !cookie.HttpOnly || cookie.SameSite != http.SameSiteLaxMode || cookie.Path != "/" {
		t.Fatalf("unsafe cookie: %#v", cookie)
	}
	raw, _ := base64.RawURLEncoding.DecodeString(cookie.Value)
	if len(raw) != 32 || sha256.Sum256(raw) != hash {
		t.Fatal("guest hash does not match random token")
	}
	again := httptest.NewRecorder()
	got, err := h.ensureGuestCookie(again, req)
	if err != nil || got != hash || len(again.Result().Cookies()) != 0 {
		t.Fatal("guest identity rotated between requests")
	}
	for _, value := range []string{"", "short", base64.RawURLEncoding.EncodeToString(make([]byte, 31))} {
		req = httptest.NewRequest("GET", "/", nil)
		req.AddCookie(&http.Cookie{Name: guestCookieName, Value: value})
		if _, ok := guestRouteHash(req); ok {
			t.Fatal("invalid guest cookie accepted")
		}
	}
}

func TestPostgresGuestRoutesSaveShareIsolationAndClaim(t *testing.T) {
	pool := dbtest.Open(t)
	h := authHandlers{rateLimits: &rateLimitStub{}, logger: slog.New(slog.NewTextHandler(io.Discard, nil)), routeService: routelib.NewService(routelib.NewPostgresStore(pool), nil)}
	req := httptest.NewRequest("GET", "/", nil)
	w := httptest.NewRecorder()
	hash, err := h.ensureGuestCookie(w, req)
	if err != nil {
		t.Fatal(err)
	}
	cookie := w.Result().Cookies()[0]
	other := &http.Cookie{Name: guestCookieName, Value: base64.RawURLEncoding.EncodeToString([]byte(strings.Repeat("b", 32)))}
	doc := json.RawMessage(`{"schemaVersion":1,"id":"guest-test","name":"Guest loop","waypoints":[{"id":"a","coordinate":{"longitude":-80,"latitude":43}},{"id":"b","coordinate":{"longitude":-79.99,"latitude":43}}],"segments":[{"id":"leg","startWaypointId":"a","endWaypointId":"b","geometry":{"type":"LineString","coordinates":[{"longitude":-80,"latitude":43},{"longitude":-79.99,"latitude":43}]},"elevations":[0,10]}],"sections":[],"markers":[],"annotationTypes":[]}`)
	call := func(c *http.Cookie, method, path, id string, payload any, fn http.HandlerFunc, want int) *httptest.ResponseRecorder {
		t.Helper()
		body, _ := json.Marshal(payload)
		r := httptest.NewRequest(method, path, strings.NewReader(string(body)))
		r = withRouteParam(r, id)
		if c != nil {
			r.AddCookie(c)
		}
		res := httptest.NewRecorder()
		fn(res, r)
		if res.Code != want {
			t.Fatalf("%s %s: %d, want %d: %s", method, path, res.Code, want, res.Body.String())
		}
		return res
	}
	payload := map[string]any{"document": doc, "rideType": "gravel", "creationKey": dbtest.UUID(t)}
	res := call(cookie, "POST", "/api/routes", "", payload, h.saveRoute, http.StatusCreated)
	var saved struct{ Route routelib.SavedRoute }
	if err := json.Unmarshal(res.Body.Bytes(), &saved); err != nil {
		t.Fatal(err)
	}
	id := saved.Route.ID
	var duplicate struct{ Route routelib.SavedRoute }
	res = call(cookie, "POST", "/api/routes", "", payload, h.saveRoute, http.StatusCreated)
	json.Unmarshal(res.Body.Bytes(), &duplicate)
	if duplicate.Route.ID != id {
		t.Fatal("retried guest save created a duplicate")
	}
	var storedHash []byte
	var account *string
	if err := pool.QueryRow(context.Background(), "SELECT owner_id::text,guest_owner_hash FROM routes WHERE id=$1", id).Scan(&account, &storedHash); err != nil {
		t.Fatal(err)
	}
	if account != nil || string(storedHash) != string(hash[:]) {
		t.Fatal("guest ownership not stored as a hash")
	}
	call(cookie, "GET", "/routes/"+id, id, nil, h.routePage, http.StatusOK)
	call(other, "GET", "/routes/"+id, id, nil, h.routePage, http.StatusNotFound)
	call(other, "POST", "/routes/"+id+"/delete", id, nil, h.deleteRoute, http.StatusNotFound)
	otherRequest := httptest.NewRequest("GET", "/routes", nil)
	otherRequest.AddCookie(other)
	otherService, _, _ := h.routeAccess(otherRequest)
	otherPage, err := otherService.ListLibrary(context.Background(), "", routelib.LibraryQuery{})
	if err != nil || otherPage.Total != 0 {
		t.Fatalf("guest library leaked routes: %+v, %v", otherPage, err)
	}
	call(other, "POST", "/api/routes/"+id+"/publish", id, map[string]bool{"published": true}, h.publishRouteAPI, http.StatusNotFound)
	payload["revision"] = 1
	call(other, "PUT", "/api/routes/"+id, id, payload, h.saveRoute, http.StatusNotFound)
	call(cookie, "PUT", "/api/routes/"+id, id, payload, h.saveRoute, http.StatusOK)
	call(cookie, "PUT", "/api/routes/"+id, id, payload, h.saveRoute, http.StatusConflict)
	res = call(cookie, "POST", "/api/routes/"+id+"/publish", id, map[string]bool{"published": true}, h.publishRouteAPI, http.StatusOK)
	var publication struct {
		PublicURL string `json:"publicURL"`
	}
	json.Unmarshal(res.Body.Bytes(), &publication)
	public, err := h.routeService.GetPublicBySlug(context.Background(), strings.TrimPrefix(publication.PublicURL, "/r/"))
	if err != nil || public.ID != id {
		t.Fatalf("guest public route unavailable: %v", err)
	}
	call(cookie, "POST", "/api/routes/"+id+"/publish", id, map[string]bool{"published": false}, h.publishRouteAPI, http.StatusOK)
	if _, err := h.routeService.GetPublicBySlug(context.Background(), public.Slug); err != routelib.ErrForbidden {
		t.Fatalf("unpublished guest route visible: %v", err)
	}
	email := "guest-claim-" + dbtest.Unique(t) + "@example.test"
	user := dbtest.User(t, pool, email)
	h.service = auth.NewService(auth.NewPostgresStore(pool), nil, auth.Config{})
	h.devAuthBypass = true
	form := url.Values{"email": {email}, "next": {"/routes"}}
	login := httptest.NewRequest("POST", "/login", strings.NewReader(form.Encode()))
	login.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	login.AddCookie(cookie)
	loginResponse := httptest.NewRecorder()
	h.requestCode(loginResponse, login)
	if loginResponse.Code != http.StatusSeeOther {
		t.Fatalf("guest sign-in failed: %d %s", loginResponse.Code, loginResponse.Body.String())
	}
	var sessionCookie *http.Cookie
	clearedGuest := false
	for _, c := range loginResponse.Result().Cookies() {
		if c.Name == sessionCookieName {
			sessionCookie = c
		}
		if c.Name == guestCookieName && c.MaxAge < 0 {
			clearedGuest = true
		}
	}
	if sessionCookie == nil || !clearedGuest {
		t.Fatal("sign-in must issue an account session and clear guest cookie after transfer")
	}
	accountUser, err := h.service.UserForToken(context.Background(), sessionCookie.Value)
	if err != nil || accountUser.ID != user {
		t.Fatal("invalid account session after guest transfer", err)
	}
	claimed, err := h.routeService.Get(context.Background(), user, id)
	if err != nil || claimed.Slug != public.Slug || claimed.Revision != 2 {
		t.Fatalf("claimed route changed or missing: %+v %v", claimed, err)
	}

	call(cookie, "GET", "/routes/"+id, id, nil, h.routePage, http.StatusNotFound)
	request := withRouteParam(httptest.NewRequest("GET", "/routes/"+id, nil), id)
	request = request.WithContext(context.WithValue(request.Context(), userContextKey{}, auth.User{ID: user}))
	response := httptest.NewRecorder()
	h.routePage(response, request)
	if response.Code != 200 {
		t.Fatal("account cannot edit claimed route")
	}
}
