package web

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/dbtest"
	routelib "github.com/munyac98/retki-go/internal/routes"
)

func serve(handler http.Handler, method, path, body string, signedIn bool) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, path, strings.NewReader(body))
	if signedIn {
		request.AddCookie(&http.Cookie{Name: sessionCookieName, Value: testSession})
	}
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, request)
	return response
}

func TestBuilderIsAnonymousAndLibraryRequiresSignIn(t *testing.T) {
	handler := testHandler(nil)

	home := serve(handler, http.MethodGet, "/", "", false)
	for _, want := range []string{`id="route-builder"`, `data-snap-url="/api/routes/snap"`, `data-routes-api="/api/routes"`, `data-routes-url="/routes"`, `data-signed-in="false"`, `data-login-url="/login"`, `data-draft-id="new"`} {
		if home.Code != http.StatusOK || !strings.Contains(home.Body.String(), want) {
			t.Fatalf("GET / = %d, missing %q", home.Code, want)
		}
	}
	if strings.Contains(home.Body.String(), "data-ride-id") {
		t.Fatal("builder still renders data-ride-id")
	}
	if signed := serve(handler, http.MethodGet, "/", "", true); !strings.Contains(signed.Body.String(), `data-signed-in="true"`) {
		t.Fatal("signed-in builder does not report data-signed-in=true")
	}

	redirects := map[string]string{
		"/routes":                "/login?next=%2Froutes",
		"/routes/" + testRouteID: "/login?next=%2Froutes%2F" + testRouteID,
		"/routes/new":            "/",
		"/manage":                "/routes",
	}
	for path, location := range redirects {
		response := serve(handler, http.MethodGet, path, "", false)
		if response.Code < 300 || response.Code > 399 || response.Header().Get("Location") != location {
			t.Errorf("GET %s = %d %q, want redirect to %q", path, response.Code, response.Header().Get("Location"), location)
		}
	}

	for _, request := range [][2]string{{http.MethodPost, "/api/routes"}, {http.MethodPut, "/api/routes/" + testRouteID}, {http.MethodPost, "/api/routes/" + testRouteID + "/publish"}} {
		response := serve(handler, request[0], request[1], `{}`, false)
		want := http.StatusUnprocessableEntity
		if request[0] == http.MethodPut || strings.HasSuffix(request[1], "/publish") {
			want = http.StatusUnauthorized
		}
		if response.Code != want || !strings.HasPrefix(response.Header().Get("Content-Type"), "application/json") {
			t.Errorf("%s %s anonymous = %d %s, want %d JSON", request[0], request[1], response.Code, response.Header().Get("Content-Type"), want)
		}
	}
}

func TestOwnerBuilderAndDownloads(t *testing.T) {
	handler := testHandler(nil)

	edit := serve(handler, http.MethodGet, "/routes/"+testRouteID, "", true)
	if edit.Code != http.StatusOK || !strings.Contains(edit.Body.String(), `id="route-initial"`) || !strings.Contains(edit.Body.String(), `data-draft-id="`+testRouteID+`"`) {
		t.Fatalf("owner builder = %d, want the saved route embedded", edit.Code)
	}
	gpx := serve(handler, http.MethodGet, "/routes/"+testRouteID+".gpx", "", true)
	if gpx.Code != http.StatusOK || gpx.Header().Get("Content-Type") != "application/gpx+xml" || gpx.Header().Get("Cache-Control") != "private, no-store" {
		t.Fatalf("owner GPX = %d %v", gpx.Code, gpx.Header())
	}
}

func TestPublicRoutePageKeepsPreviewContract(t *testing.T) {
	handler := testHandler(nil)

	page := serve(handler, http.MethodGet, "/r/"+testRoute.Slug, "", false)
	body := page.Body.String()
	for _, want := range []string{`id="public-route-map"`, `data-mapbox-token="pk.test"`, `id="public-route-legend"`, `id="public-route-details"`, `id="public-route"`, "/assets/mapper/preview.js", `data-public-gpx href="/r/` + testRoute.Slug + `.gpx?variant="`, "data-public-route-name", "data-public-route-summary", "data-share", "/assets/public-route.js"} {
		if page.Code != http.StatusOK || !strings.Contains(body, want) {
			t.Fatalf("public page = %d, missing %q", page.Code, want)
		}
	}
	if serve(handler, http.MethodGet, "/r/"+testRoute.Slug+"?variant=missing", "", false).Code != http.StatusNotFound {
		t.Fatal("unknown variant should 404")
	}
	gpx := serve(handler, http.MethodGet, "/r/"+testRoute.Slug+".gpx", "", false)
	if gpx.Code != http.StatusOK || gpx.Header().Get("Content-Type") != "application/gpx+xml" {
		t.Fatalf("public GPX = %d", gpx.Code)
	}
}

func TestRoutingLimitScopesAnonymousTrafficByIP(t *testing.T) {
	handlers := authHandlers{}
	request := httptest.NewRequest(http.MethodPost, "/api/routes/snap", nil)
	request.RemoteAddr = "203.0.113.9:4321"
	if check := handlers.routingLimit(request, "routing", routingPolicy); check.scope != "routing:ip" || check.identifier != "203.0.113.9" {
		t.Fatalf("anonymous limit = %+v, want routing:ip by client address", check)
	}
	request = request.WithContext(context.WithValue(request.Context(), userContextKey{}, auth.User{ID: "user-1"}))
	if check := handlers.routingLimit(request, "surface", surfacePolicy); check.scope != "surface:user" || check.identifier != "user-1" {
		t.Fatalf("signed-in limit = %+v, want surface:user by user ID", check)
	}
}

func TestSafeNextOnlyAllowsLocalPaths(t *testing.T) {
	for raw, want := range map[string]string{
		"":                     "/routes",
		"/":                    "/",
		"/routes/abc?x=1":      "/routes/abc?x=1",
		"//evil.example":       "/routes",
		"https://evil.example": "/routes",
		"/\\evil.example":      "/routes",
	} {
		if got := safeNext(raw); got != want {
			t.Errorf("safeNext(%q) = %q, want %q", raw, got, want)
		}
	}
}

func TestPostgresRouteSaveConflictAndPublish(t *testing.T) {
	pool := dbtest.Open(t)
	suffix := dbtest.Unique(t)
	owner := dbtest.User(t, pool, "builder-"+suffix+"@example.test")
	other := dbtest.User(t, pool, "other-"+suffix+"@example.test")
	h := authHandlers{rateLimits: &rateLimitStub{}, logger: slog.New(slog.NewTextHandler(io.Discard, nil)), routeService: routelib.NewService(routelib.NewPostgresStore(pool), nil)}
	document := func(name string) json.RawMessage {
		return json.RawMessage(`{"schemaVersion":1,"id":"builder-test","name":"` + name + `","style":{"color":"#285b4d"},"waypoints":[{"id":"a","coordinate":{"longitude":-80,"latitude":43}},{"id":"b","coordinate":{"longitude":-79.99,"latitude":43}}],"segments":[{"id":"leg","startWaypointId":"a","endWaypointId":"b","geometry":{"type":"LineString","coordinates":[{"longitude":-80,"latitude":43},{"longitude":-79.99,"latitude":43}]},"elevations":[0,100]}],"sections":[],"markers":[],"annotationTypes":[]}`)
	}
	call := func(userID, method, path string, handler http.HandlerFunc, routeID string, payload any, want int, result any) {
		t.Helper()
		body, _ := json.Marshal(payload)
		request := httptest.NewRequest(method, path, strings.NewReader(string(body)))
		request = withRouteParam(request, routeID)
		request = request.WithContext(context.WithValue(request.Context(), userContextKey{}, auth.User{ID: userID}))
		response := httptest.NewRecorder()
		handler(response, request)
		if response.Code != want {
			t.Fatalf("%s %s status %d, want %d: %s", method, path, response.Code, want, response.Body.String())
		}
		if result != nil && json.Unmarshal(response.Body.Bytes(), result) != nil {
			t.Fatalf("%s %s: bad JSON %s", method, path, response.Body.String())
		}
	}
	type saved struct {
		Route   routelib.SavedRoute `json:"route"`
		EditURL string              `json:"editURL"`
	}

	var first saved
	call(owner, http.MethodPost, "/api/routes", h.saveRoute, "", map[string]any{"document": document("Original " + suffix), "rideType": "road"}, http.StatusCreated, &first)
	if first.EditURL != "/routes/"+first.Route.ID || first.Route.Slug != "" || first.Route.PublishedAt != nil {
		t.Fatalf("created = %+v, want unpublished route with /routes/{id} edit URL", first)
	}
	var updated saved
	call(owner, http.MethodPut, "/api/routes/"+first.Route.ID, h.saveRoute, first.Route.ID, map[string]any{"document": document("Renamed " + suffix), "rideType": "road", "revision": first.Route.Revision}, http.StatusOK, &updated)
	if updated.Route.Revision != first.Route.Revision+1 {
		t.Fatalf("revision = %d, want %d", updated.Route.Revision, first.Route.Revision+1)
	}
	call(owner, http.MethodPut, "/api/routes/"+first.Route.ID, h.saveRoute, first.Route.ID, map[string]any{"document": document("Stale"), "rideType": "road", "revision": first.Route.Revision}, http.StatusConflict, nil)
	call(other, http.MethodPut, "/api/routes/"+first.Route.ID, h.saveRoute, first.Route.ID, map[string]any{"document": document("Hijack"), "rideType": "road", "revision": updated.Route.Revision}, http.StatusNotFound, nil)
	call(owner, http.MethodPost, "/api/routes", h.saveRoute, "", map[string]any{"document": nil, "rideType": "road"}, http.StatusUnprocessableEntity, nil)

	var publish struct {
		Published bool   `json:"published"`
		PublicURL string `json:"publicURL"`
	}
	call(other, http.MethodPost, "/publish", h.publishRouteAPI, first.Route.ID, map[string]any{"published": true}, http.StatusNotFound, nil)
	call(owner, http.MethodPost, "/publish", h.publishRouteAPI, first.Route.ID, map[string]any{"published": true}, http.StatusOK, &publish)
	if !publish.Published || !strings.HasPrefix(publish.PublicURL, "/r/renamed-"+suffix+"-") {
		t.Fatalf("publish = %+v, want public URL from the route name", publish)
	}
	// Publishing must not bump the revision, so the open builder can keep saving.
	call(owner, http.MethodPut, "/api/routes/"+first.Route.ID, h.saveRoute, first.Route.ID, map[string]any{"document": document("Renamed " + suffix), "rideType": "road", "revision": updated.Route.Revision}, http.StatusOK, nil)
}

func withRouteParam(request *http.Request, routeID string) *http.Request {
	routeContext := chi.NewRouteContext()
	routeContext.URLParams.Add("routeID", routeID)
	return request.WithContext(context.WithValue(request.Context(), chi.RouteCtxKey, routeContext))
}

func TestSurfaceAnalysisDisabledBeforeProviderOrBody(t *testing.T) {
	h := authHandlers{surfaceAnalyzer: &routelib.SurfaceAnalyzer{}}
	response := httptest.NewRecorder()
	h.analyzeSurface(response, httptest.NewRequest("POST", "/api/routes/surface", strings.NewReader("invalid JSON")))
	if response.Code != http.StatusServiceUnavailable {
		t.Fatalf("disabled surface analysis = %d", response.Code)
	}
}

type failingRouteEngine struct{ err error }

func (engine failingRouteEngine) Snap(context.Context, []routelib.Point, string) (routelib.SnappedRoute, error) {
	return routelib.SnappedRoute{}, engine.err
}

func TestRoutingFailuresDistinguishRoadRestrictions(t *testing.T) {
	for _, tc := range []struct {
		err     error
		message string
	}{
		{routelib.ErrNoRoute, "No route could be found"},
		{routelib.ErrUnsuitableRoad, "unsuitable for Road routing"},
		{routelib.ErrUnavailable, "Routing is temporarily unavailable"},
	} {
		h := authHandlers{rateLimits: &rateLimitStub{}, logger: slog.New(slog.NewTextHandler(io.Discard, nil)), routeService: routelib.NewService(routeStoreStub{}, failingRouteEngine{err: tc.err})}
		request := httptest.NewRequest(http.MethodPost, "/api/routes/snap", strings.NewReader(`{"points":[{"lng":-79.9,"lat":43.25},{"lng":-79.89,"lat":43.25}],"rideType":"road"}`))
		response := httptest.NewRecorder()
		h.snapRoute(response, request)
		if response.Code < 400 || !strings.Contains(response.Body.String(), tc.message) {
			t.Fatalf("error %v = %d %s, want %q", tc.err, response.Code, response.Body.String(), tc.message)
		}
	}
}
