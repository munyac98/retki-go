package routes

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"testing"
)

type routeStoreStub struct {
	created     SavedRoute
	stored      SavedRoute
	publicSlug  string
	archivedID  string
	publishSlug []string
	slugTaken   int
}

func (*routeStoreStub) ListLibrary(context.Context, Owner, LibraryQuery) (LibraryPage, error) {
	return LibraryPage{}, nil
}
func (store *routeStoreStub) Get(context.Context, Owner, string) (SavedRoute, error) {
	return store.stored, nil
}
func (store *routeStoreStub) GetPublicBySlug(_ context.Context, slug string) (SavedRoute, error) {
	store.publicSlug = slug
	return store.stored, nil
}
func (store *routeStoreStub) Create(_ context.Context, _ Owner, route SavedRoute) (SavedRoute, error) {
	store.created = route
	return route, nil
}
func (store *routeStoreStub) UpdateDrawn(_ context.Context, _ Owner, _ string, route SavedRoute) (SavedRoute, error) {
	return route, nil
}
func (store *routeStoreStub) Archive(_ context.Context, _ Owner, routeID string) error {
	store.archivedID = routeID
	return nil
}
func (store *routeStoreStub) SetPublished(_ context.Context, _ Owner, _ string, published bool, slug string) (SavedRoute, error) {
	store.publishSlug = append(store.publishSlug, slug)
	if store.slugTaken > 0 {
		store.slugTaken--
		return SavedRoute{}, ErrSlugTaken
	}
	route := store.stored
	if slug != "" {
		route.Slug = slug
	}
	if published {
		route.PublicURL = "/r/" + route.Slug
	}
	return route, nil
}

func TestGetPublicBySlugTrimsAndRejectsEmpty(t *testing.T) {
	store := &routeStoreStub{stored: SavedRoute{ID: "route-1", Name: "Waterfront"}}
	service := NewService(store, nil)

	route, err := service.GetPublicBySlug(context.Background(), " waterfront-ab12cd ")
	if err != nil {
		t.Fatalf("GetPublicBySlug() error = %v", err)
	}
	if route.ID != "route-1" || store.publicSlug != "waterfront-ab12cd" {
		t.Fatalf("public route/store inputs = %#v, %q", route, store.publicSlug)
	}
	if _, err := service.GetPublicBySlug(context.Background(), ""); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("empty slug error = %v, want ErrInvalidInput", err)
	}
}

func TestGPXRejectsRouteWithoutGeometry(t *testing.T) {
	if _, _, err := GPX(SavedRoute{ID: "route-1"}, ""); !errors.Is(err, ErrUnsupported) {
		t.Fatalf("GPX() error = %v, want ErrUnsupported", err)
	}
}

func TestSetPublishedAssignsSlugOnceAndRetriesCollisions(t *testing.T) {
	store := &routeStoreStub{stored: SavedRoute{ID: "route-1", Name: "Morning Loop!"}, slugTaken: 1}
	service := NewService(store, nil)

	route, err := service.SetPublished(context.Background(), "user", "route-1", true)
	if err != nil {
		t.Fatalf("SetPublished() error = %v", err)
	}
	if len(store.publishSlug) != 2 {
		t.Fatalf("slug attempts = %v, want one retry after a collision", store.publishSlug)
	}
	if !strings.HasPrefix(route.Slug, "morning-loop-") || len(route.Slug) != len("morning-loop-")+6 || route.PublicURL != "/r/"+route.Slug {
		t.Fatalf("published route = %#v, want readable slug with 6-char suffix", route)
	}

	// A route that already has a slug keeps it on re-publish (store receives "").
	store.stored = route
	store.publishSlug = nil
	if _, err := service.SetPublished(context.Background(), "user", "route-1", true); err != nil {
		t.Fatalf("re-publish error = %v", err)
	}
	if len(store.publishSlug) != 1 || store.publishSlug[0] != "" {
		t.Fatalf("re-publish slug args = %v, want existing slug kept", store.publishSlug)
	}
	if _, err := service.SetPublished(context.Background(), "user", " ", true); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("blank id error = %v, want ErrInvalidInput", err)
	}
}

func TestNewSlugFallsBackForUnsluggableNames(t *testing.T) {
	value, err := newSlug("!!!")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(value, "route-") {
		t.Fatalf("newSlug(\"!!!\") = %q, want route- prefix", value)
	}
}

type routeEngineStub struct {
	rideType string
}

func (engine *routeEngineStub) Snap(_ context.Context, points []Point, rideType string) (SnappedRoute, error) {
	engine.rideType = rideType
	return SnappedRoute{Points: points}, nil
}

func TestSnapSelectsProfileAndRejectsBadCoordinates(t *testing.T) {
	engine := &routeEngineStub{}
	service := NewService(&routeStoreStub{}, engine)
	points := []Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.85}}

	if _, err := service.Snap(context.Background(), points, "road"); err != nil {
		t.Fatalf("Snap() error = %v", err)
	}
	if engine.rideType != "road" {
		t.Fatalf("ride type = %q, want road", engine.rideType)
	}
	points[1].Latitude = 91
	if _, err := service.Snap(context.Background(), points, "road"); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("invalid coordinate error = %v, want ErrInvalidInput", err)
	}
}

func TestSaveProjectionPersistsCalculatedRoute(t *testing.T) {
	store := &routeStoreStub{}
	service := NewService(store, nil)
	document := json.RawMessage(`{"schemaVersion":1,"id":"waterfront","name":" Waterfront ","waypoints":[{"id":"a","coordinate":{"longitude":-79.87,"latitude":43.25}},{"id":"b","coordinate":{"longitude":-79.85,"latitude":43.26}}],"segments":[{"id":"leg","startWaypointId":"a","endWaypointId":"b","geometry":{"type":"LineString","coordinates":[{"longitude":-79.87,"latitude":43.25},{"longitude":-79.85,"latitude":43.26}]},"elevations":[100,125]}],"sections":[],"markers":[],"annotationTypes":[]}`)
	projection, err := ProjectMapperDocument(document, "gravel")
	if err != nil {
		t.Fatal(err)
	}

	if _, err := service.SaveProjection(context.Background(), "user", projection, ""); err != nil {
		t.Fatalf("SaveProjection() error = %v", err)
	}
	if store.created.Name != "Waterfront" || store.created.RideType != "gravel" || store.created.DistanceM <= 0 || store.created.ElevationGainM != 25 || len(store.created.Variants) == 0 {
		t.Fatalf("created route = %#v, want calculated drawn route", store.created)
	}
	var coordinates [][]float64
	if err := json.Unmarshal(store.created.Geometry, &coordinates); err != nil || len(coordinates) != 2 {
		t.Fatalf("geometry = %s, error = %v", store.created.Geometry, err)
	}
	if _, err := service.SaveProjection(context.Background(), "user", projection, "not-a-uuid"); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("bad creation key error = %v, want ErrInvalidInput", err)
	}
	if _, err := ProjectMapperDocument(document, "track"); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("invalid ride type error = %v, want ErrInvalidInput", err)
	}
}

func TestNormalizeAnnotationsValidatesRouteAppearance(t *testing.T) {
	valid := json.RawMessage(`{"version":2,"appearance":{"color":"#2563eb","width":7,"directionIcon":"arrow"},"guides":[],"sections":[],"markers":[]}`)
	if _, err := normalizeAnnotations(valid); err != nil {
		t.Fatalf("normalizeAnnotations() valid appearance error = %v", err)
	}
	styled := json.RawMessage(`{"version":2,"appearance":{"color":"#2563eb","width":7,"directionIcon":"arrow","pattern":"dashed"},"guides":[],"sections":[],"markers":[]}`)
	normalized, err := normalizeAnnotations(styled)
	if err != nil {
		t.Fatalf("styled appearance error = %v", err)
	}
	var decoded RouteAnnotations
	if err := json.Unmarshal(normalized, &decoded); err != nil {
		t.Fatal(err)
	}
	if decoded.Appearance.Color != "#2563eb" || decoded.Appearance.Pattern != "dashed" {
		t.Fatalf("appearance lost on normalization: %+v", decoded.Appearance)
	}

	invalid := []json.RawMessage{
		json.RawMessage(`{"version":2,"appearance":{"color":"#2563eb","width":7,"directionIcon":"arrow","pattern":"javascript:bad"},"guides":[],"sections":[],"markers":[]}`),
		json.RawMessage(`{"version":2,"appearance":{"color":"#2563eb","width":7,"directionIcon":"arrow","pattern":"invalid"},"guides":[],"sections":[],"markers":[]}`),
		json.RawMessage(`{"version":2,"appearance":{"color":"blue","width":7,"directionIcon":"arrow"},"guides":[],"sections":[],"markers":[]}`),
		json.RawMessage(`{"version":2,"appearance":{"color":"#2563eb","width":12,"directionIcon":"arrow"},"guides":[],"sections":[],"markers":[]}`),
		json.RawMessage(`{"version":2,"appearance":{"color":"#2563eb","width":7,"directionIcon":"sparkles"},"guides":[],"sections":[],"markers":[]}`),
	}
	for _, raw := range invalid {
		if _, err := normalizeAnnotations(raw); !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("normalizeAnnotations(%s) error = %v, want ErrInvalidInput", raw, err)
		}
	}
}

func TestArchiveRequiresRouteID(t *testing.T) {
	store := &routeStoreStub{}
	service := NewService(store, nil)
	if err := service.Archive(context.Background(), "user", " "); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("Archive() error = %v, want ErrInvalidInput", err)
	}
	if err := service.Archive(context.Background(), "user", "route"); err != nil {
		t.Fatalf("Archive() error = %v", err)
	}
	if store.archivedID != "route" {
		t.Fatalf("archived ID = %q, want route", store.archivedID)
	}
}

func TestGPXExportPreservesNameAndPoints(t *testing.T) {
	route := SavedRoute{Name: "Morning loop", RideType: "road", Geometry: json.RawMessage(`[[-79.87,43.25,100],[-79.85,43.26,125]]`)}
	_, exported, err := GPX(route, "")
	if err != nil {
		t.Fatalf("GPX() error = %v", err)
	}
	if !strings.Contains(string(exported), "Morning loop") || !strings.Contains(string(exported), "43.25") {
		t.Fatalf("exported GPX did not preserve route metadata and points: %s", exported)
	}
}

func (*routeStoreStub) ClaimGuestRoutes(context.Context, []byte, string) error { return nil }

func TestPreviewUsesTheRouteColourAndRejectsUnsafeValues(t *testing.T) {
	for _, test := range []struct{ annotations, want string }{
		{`{"version":2,"appearance":{"color":"#e11d48","width":6,"directionIcon":"arrow"},"guides":[],"sections":[],"markers":[]}`, "#e11d48"},
		{`{"version":2,"appearance":{"color":"red\"/><script>","width":6,"directionIcon":"arrow"},"guides":[],"sections":[],"markers":[]}`, defaultRouteColor},
		{``, defaultRouteColor},
	} {
		store := &routeStoreStub{stored: SavedRoute{ID: "route-1", Geometry: json.RawMessage(`[[24.9,60.1],[24.95,60.2]]`), Annotations: json.RawMessage(test.annotations)}}
		preview, err := NewService(store, nil).PreviewGeometry(context.Background(), "user", "route-1")
		if err != nil || preview.Color != test.want || len(preview.Geometry) == 0 {
			t.Errorf("annotations %q: preview = %+v, %v; want colour %s", test.annotations, preview, err, test.want)
		}
	}
}
