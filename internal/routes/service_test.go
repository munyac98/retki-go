package routes

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"testing"
)

type routeStoreStub struct {
	created       SavedRoute
	publicRoute   SavedRoute
	publicSlug    string
	publicRouteID string
	managedRoute  SavedRoute
	archivedID    string
	updatedName   string
	updatedType   string
}

func (*routeStoreStub) CountForRide(context.Context, string, string, bool) (int, error) {
	return 0, nil
}

func (*routeStoreStub) ListMetadataByID(context.Context, string, string, []string, bool) ([]SavedRoute, error) {
	return nil, nil
}

func (*routeStoreStub) ListLibrary(context.Context, string, string, bool, LibraryQuery) (LibraryPage, error) {
	return LibraryPage{}, nil
}
func (store *routeStoreStub) ResolveReference(context.Context, string, string, string, bool) (SavedRoute, error) {
	return store.managedRoute, nil
}
func (*routeStoreStub) ListForRide(context.Context, string, string, bool) ([]SavedRoute, error) {
	return nil, nil
}
func (*routeStoreStub) DateOptionIDs(context.Context, string, string, string, bool) ([]string, error) {
	return nil, nil
}
func (*routeStoreStub) SetDateOptions(context.Context, string, string, string, string, []string, bool) error {
	return nil
}
func (store *routeStoreStub) GetForRide(context.Context, string, string, string, bool) (SavedRoute, error) {
	return store.managedRoute, nil
}
func (store *routeStoreStub) Create(_ context.Context, _, _ string, route SavedRoute, _ bool) (SavedRoute, error) {
	store.created = route
	return route, nil
}
func (store *routeStoreStub) Archive(_ context.Context, _, _, routeID string, _ bool) error {
	store.archivedID = routeID
	return nil
}
func (store *routeStoreStub) Update(_ context.Context, _, _, _ string, name, rideType string, _ bool) (SavedRoute, error) {
	store.updatedName = name
	store.updatedType = rideType
	return SavedRoute{Name: name, RideType: rideType}, nil
}
func (store *routeStoreStub) UpdateGPX(_ context.Context, _, _, _ string, route SavedRoute, _ bool) (SavedRoute, error) {
	store.created = route
	return route, nil
}
func (store *routeStoreStub) UpdateDrawn(_ context.Context, _, _, _ string, route SavedRoute, _ bool) (SavedRoute, error) {
	return route, nil
}
func (store *routeStoreStub) GetForDownload(_ context.Context, _, slug, routeID string, _ bool) (SavedRoute, error) {
	store.publicSlug = slug
	store.publicRouteID = routeID
	return store.publicRoute, nil
}

func TestPreviewUsesPublicAccessBoundary(t *testing.T) {
	store := &routeStoreStub{publicRoute: SavedRoute{ID: "route-1", Name: "Waterfront"}}
	service := NewService(store, nil)

	route, err := service.Preview(context.Background(), "viewer", " morning-ride ", " route-1 ", false)
	if err != nil {
		t.Fatalf("Preview() error = %v", err)
	}
	if route.ID != "route-1" || store.publicSlug != "morning-ride" || store.publicRouteID != "route-1" {
		t.Fatalf("preview route/store inputs = %#v, %q, %q", route, store.publicSlug, store.publicRouteID)
	}
	if _, err := service.Preview(context.Background(), "viewer", "", "route-1", false); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("empty slug error = %v, want ErrInvalidInput", err)
	}
}

func TestDownloadRejectsExternalRoute(t *testing.T) {
	store := &routeStoreStub{publicRoute: SavedRoute{ID: "route-1", SourceType: "external", ExternalURL: "https://example.test/route"}}
	service := NewService(store, nil)
	if _, _, err := service.DownloadGPX(context.Background(), "viewer", "ride", "route-1", false); !errors.Is(err, ErrUnsupported) {
		t.Fatalf("DownloadGPX() error = %v, want ErrUnsupported", err)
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

func TestSaveDrawnPersistsCalculatedRoute(t *testing.T) {
	store := &routeStoreStub{}
	service := NewService(store, nil)
	points := []Point{
		{Latitude: 43.25, Longitude: -79.87, Elevation: 100},
		{Latitude: 43.26, Longitude: -79.85, Elevation: 125},
	}

	if _, err := service.SaveDrawn(context.Background(), "user", "ride", " Waterfront ", "gravel", points, points, json.RawMessage(`{"version":2,"guides":[],"sections":[],"markers":[]}`), "", false); err != nil {
		t.Fatalf("SaveDrawn() error = %v", err)
	}
	if store.created.Name != "Waterfront" || store.created.SourceType != "drawn" || store.created.DistanceM <= 0 || store.created.ElevationGainM != 25 {
		t.Fatalf("created route = %#v, want calculated drawn route", store.created)
	}
	var coordinates [][]float64
	if err := json.Unmarshal(store.created.Geometry, &coordinates); err != nil || len(coordinates) != 2 {
		t.Fatalf("geometry = %s, error = %v", store.created.Geometry, err)
	}
}

func TestNormalizeAnnotationsValidatesRouteAppearance(t *testing.T) {
	valid := json.RawMessage(`{"version":2,"appearance":{"color":"#2563eb","width":7,"directionIcon":"arrow"},"guides":[],"sections":[],"markers":[]}`)
	if _, err := normalizeAnnotations(valid); err != nil {
		t.Fatalf("normalizeAnnotations() valid appearance error = %v", err)
	}
	styled := json.RawMessage(`{"version":2,"appearance":{"color":"#2563eb","width":7,"directionIcon":"arrow","gradient":"sunset","pattern":"dashed"},"guides":[],"sections":[],"markers":[]}`)
	normalized, err := normalizeAnnotations(styled)
	if err != nil {
		t.Fatalf("styled appearance error = %v", err)
	}
	var decoded RouteAnnotations
	if err := json.Unmarshal(normalized, &decoded); err != nil {
		t.Fatal(err)
	}
	if decoded.Appearance.Gradient != "sunset" || decoded.Appearance.Pattern != "dashed" {
		t.Fatalf("appearance lost on normalization: %+v", decoded.Appearance)
	}

	invalid := []json.RawMessage{
		json.RawMessage(`{"version":2,"appearance":{"color":"#2563eb","width":7,"directionIcon":"arrow","gradient":"javascript:bad"},"guides":[],"sections":[],"markers":[]}`),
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

func TestArchiveRequiresScopedIdentifiers(t *testing.T) {
	store := &routeStoreStub{}
	service := NewService(store, nil)
	if err := service.Archive(context.Background(), "user", "", "route", false); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("Archive() error = %v, want ErrInvalidInput", err)
	}
	if err := service.Archive(context.Background(), "user", "ride", "route", false); err != nil {
		t.Fatalf("Archive() error = %v", err)
	}
	if store.archivedID != "route" {
		t.Fatalf("archived ID = %q, want route", store.archivedID)
	}
}

func TestUpdateNormalizesRouteMetadata(t *testing.T) {
	store := &routeStoreStub{}
	service := NewService(store, nil)
	route, err := service.Update(context.Background(), "user", "ride", "route", "  Waterfront  ", " gravel ", false)
	if err != nil {
		t.Fatalf("Update() error = %v", err)
	}
	if route.Name != "Waterfront" || route.RideType != "gravel" || store.updatedName != "Waterfront" {
		t.Fatalf("updated route = %#v, store name = %q", route, store.updatedName)
	}
	if _, err := service.Update(context.Background(), "user", "ride", "route", "Route", "track", false); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("invalid type error = %v, want ErrInvalidInput", err)
	}
}

func TestGPXUploadAndExportPreserveUsableGeometry(t *testing.T) {
	store := &routeStoreStub{}
	service := NewService(store, nil)
	gpxData := []byte(`<?xml version="1.0"?><gpx version="1.1" creator="test" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Test</name><trkseg><trkpt lat="43.2500" lon="-79.8700"><ele>100</ele></trkpt><trkpt lat="43.2600" lon="-79.8500"><ele>125</ele></trkpt></trkseg></trk></gpx>`)

	route, err := service.UploadGPX(context.Background(), "user", "ride", "Morning loop", "road", "../unsafe.gpx", gpxData, false)
	if err != nil {
		t.Fatalf("UploadGPX() error = %v", err)
	}
	if route.Filename != "unsafe.gpx" || route.DistanceM <= 0 || route.ElevationGainM != 25 {
		t.Fatalf("uploaded route = %#v, want sanitized, measured route", route)
	}
	exported, err := encodeGPX(route)
	if err != nil {
		t.Fatalf("encodeGPX() error = %v", err)
	}
	if !strings.Contains(string(exported), "Morning loop") || !strings.Contains(string(exported), "43.25") {
		t.Fatalf("exported GPX did not preserve route metadata and points: %s", exported)
	}
}
