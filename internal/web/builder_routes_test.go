package web

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/dbtest"
	"github.com/munyac98/retki-go/internal/rides"
	"github.com/munyac98/retki-go/internal/routes"
)

func TestPostgresBuilderDocumentSaveAndConflict(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	suffix := dbtest.Unique(t)
	owner := dbtest.User(t, pool, "builder-"+suffix+"@example.test", false)
	var rideID string
	if err := pool.QueryRow(ctx, `INSERT INTO rides (owner_id,name,slug) VALUES ($1,'Builder',$2) RETURNING id::text`, owner, "builder-"+suffix).Scan(&rideID); err != nil {
		t.Fatal(err)
	}
	h := authHandlers{rideService: rides.NewService(rides.NewPostgresStore(pool)), routeService: routes.NewService(routes.NewPostgresStore(pool), nil)}
	document := json.RawMessage(`{"schemaVersion":1,"id":"builder-test","name":"Original","style":{"color":"#285b4d"},"waypoints":[{"id":"a","coordinate":{"longitude":-80,"latitude":43}},{"id":"b","coordinate":{"longitude":-79.99,"latitude":43}}],"segments":[{"id":"leg","startWaypointId":"a","endWaypointId":"b","geometry":{"type":"LineString","coordinates":[{"longitude":-80,"latitude":43},{"longitude":-79.99,"latitude":43}]},"elevations":[0,100]}],"sections":[],"markers":[],"annotationTypes":[]}`)
	save := func(method, routeID string, revision int64, doc json.RawMessage, want int) routes.SavedRoute {
		t.Helper()
		body, err := json.Marshal(map[string]any{"document": doc, "rideType": "road", "revision": revision})
		if err != nil {
			t.Fatal(err)
		}
		request := httptest.NewRequest(method, "/builder", strings.NewReader(string(body)))
		routeCtx := chi.NewRouteContext()
		routeCtx.URLParams.Add("rideID", rideID)
		routeCtx.URLParams.Add("routeID", routeID)
		request = request.WithContext(context.WithValue(context.WithValue(ctx, chi.RouteCtxKey, routeCtx), userContextKey{}, auth.User{ID: owner}))
		response := httptest.NewRecorder()
		h.saveBuilderRoute(response, request)
		if response.Code != want {
			t.Fatalf("%s status %d, want %d", method, response.Code, want)
		}
		var result struct{ Route routes.SavedRoute }
		if want < 300 && json.Unmarshal(response.Body.Bytes(), &result) != nil {
			t.Fatal("invalid saved-route response")
		}
		return result.Route
	}
	first := save("POST", "", 0, document, 201)
	if first.Name != "Original" || first.DistanceM < 1 || first.ElevationGainM != 100 || len(first.VariantOptions()) != 1 {
		t.Fatal("canonical save lost projected route data")
	}
	updatedDocument := json.RawMessage(strings.Replace(string(document), `"Original"`, `"Updated"`, 1))
	updated := save("PUT", first.ID, first.Revision, updatedDocument, 200)
	if updated.Name != "Updated" || updated.Revision <= first.Revision {
		t.Fatal("route update did not advance its revision")
	}
	save("PUT", first.ID, first.Revision, document, 409)
	save("POST", "", 0, json.RawMessage(`null`), 422)
	stored, err := h.routeService.GetForRide(ctx, owner, rideID, first.ID, false)
	if err != nil || stored.Name != "Updated" {
		t.Fatal("rejected save overwrote the route")
	}
}

type forbiddenBuilderRideStore struct{ rides.Store }

func (forbiddenBuilderRideStore) GetForUser(context.Context, string, string, bool) (rides.Ride, error) {
	return rides.Ride{}, rides.ErrForbidden
}

func TestBuilderRouteSavesRejectUnauthorizedAccess(t *testing.T) {
	for _, method := range []string{http.MethodPost, http.MethodPut} {
		for _, signedIn := range []bool{false, true} {
			request := httptest.NewRequest(method, "/api/manage/rides/private/routes", nil)
			want := http.StatusUnauthorized
			if signedIn {
				request = request.WithContext(context.WithValue(request.Context(), userContextKey{}, auth.User{ID: "outsider"}))
				want = http.StatusNotFound
			}
			handlers := authHandlers{rideService: rides.NewService(forbiddenBuilderRideStore{})}
			response := httptest.NewRecorder()
			handlers.saveBuilderRoute(response, request)
			if response.Code != want {
				t.Fatalf("%s signedIn=%v: status %d, want %d", method, signedIn, response.Code, want)
			}
			if response.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("private route response must not be cached")
			}
		}
	}
}
