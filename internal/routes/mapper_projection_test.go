package routes

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"testing"

	"github.com/munyac98/retki-go/internal/dbtest"
)

func TestMapperSaveRejectsInvalidNames(t *testing.T) {
	for _, name := range []string{"", " \t ", strings.Repeat("x", 101)} {
		var doc map[string]any
		if err := json.Unmarshal([]byte(canonicalGraphFixture), &doc); err != nil {
			t.Fatal(err)
		}
		doc["name"] = name
		raw, err := json.Marshal(doc)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := ProjectMapperDocument(raw, "road"); !errors.Is(err, ErrInvalidInput) {
			t.Errorf("name %q: got %v, want invalid input", name, err)
		}
	}
}

// A stored version-2 graph intentionally has no duplicate active snapshot.
const canonicalGraphFixture = `{
 "schemaVersion":1,"id":"fixture","name":"Fixture","style":{"color":"#285b4d"},
 "waypoints":[],"segments":[],"sections":[],"markers":[],"annotationTypes":[],
 "activeVariantId":"alternate",
 "variantNetwork":{"waypoints":[{"id":"a","coordinate":{"longitude":-80,"latitude":43}},{"id":"b","coordinate":{"longitude":-79.99,"latitude":43}}],
 "segments":[{"id":"leg","startWaypointId":"a","endWaypointId":"b","geometry":{"type":"LineString","coordinates":[{"longitude":-80,"latitude":43},{"longitude":-79.99,"latitude":43}]},"elevations":[0,100]}]},
 "variants":[
 {"id":"primary","name":"Full route","waypointIds":["a","b"],"traversal":[{"segmentId":"leg","direction":"forward"}],"sections":[],"markers":[{"id":"water","kind":"water","label":"Refill","anchor":{"segmentId":"leg","offset":0.5}}],"style":{"color":"#285b4d"}},
 {"id":"alternate","name":"Return","sourceVariantId":"primary","waypointIds":["b","a"],"traversal":[{"segmentId":"leg","direction":"reverse"}],"sections":[],"markers":[],"style":{"color":"#2563eb"}}],
 "extensions":{"retki.routing":{"primary":"road","alternate":"gravel"}}
}`

func TestCanonicalGraphProjectsExportsWithoutStoringDuplicateVariantPaths(t *testing.T) {
	projection, err := ProjectMapperDocument(json.RawMessage(canonicalGraphFixture), "road")
	if err != nil {
		t.Fatal(err)
	}
	var envelope struct {
		Version        int
		MapperDocument json.RawMessage
		Variants       []map[string]json.RawMessage
	}
	if err := json.Unmarshal(projection.variants, &envelope); err != nil {
		t.Fatal(err)
	}
	if envelope.Version != 2 || len(envelope.Variants) != 2 {
		t.Fatal("missing versioned variant summaries")
	}
	for _, variant := range envelope.Variants {
		if _, duplicated := variant["path"]; duplicated {
			t.Fatal("variant summary duplicates stored geometry")
		}
	}
	if !projection.points[0].hasElevation || projection.points[0].Elevation != 0 {
		t.Fatal("measured sea level must survive projection")
	}
	geometry, _ := encodeGeometry(projection.points)
	route := SavedRoute{Name: projection.name, RideType: projection.rideType, Geometry: geometry, Variants: projection.variants}
	alternate, err := route.WithVariant("alternate")
	if err != nil {
		t.Fatal(err)
	}
	if alternate.Name != "Return" || alternate.RideType != "gravel" {
		t.Fatalf("wrong selected variant: %s/%s", alternate.Name, alternate.RideType)
	}
	var coordinates [][]float64
	if err := json.Unmarshal(alternate.Geometry, &coordinates); err != nil {
		t.Fatal(err)
	}
	if coordinates[0][0] != -79.99 || coordinates[0][2] != 100 || coordinates[1][2] != 0 {
		t.Fatal("reverse traversal lost coordinate/elevation orientation")
	}
	var annotations RouteAnnotations
	if err := json.Unmarshal(projection.annotations, &annotations); err != nil {
		t.Fatal(err)
	}
	if len(annotations.Markers) != 1 || annotations.Markers[0].Type != "WATER" {
		t.Fatal("primary annotations must survive a different active variant")
	}
}

// The service stores flattened paths without re-deriving them, which is only
// safe because nothing but ProjectMapperDocument can fill a projection.
func TestServiceRejectsProjectionsNotMadeFromADocument(t *testing.T) {
	store := &routeStoreStub{}
	service := NewService(store, nil)
	if _, err := service.SaveProjection(context.Background(), "user", MapperProjection{}, ""); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("SaveProjection(zero) error = %v, want ErrInvalidInput", err)
	}
	if _, err := service.UpdateProjection(context.Background(), "user", "route-1", MapperProjection{}, 1); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("UpdateProjection(zero) error = %v, want ErrInvalidInput", err)
	}
	if store.created.Name != "" {
		t.Fatal("zero projection reached the store")
	}
}

// Saving already-drawn geometry must not reuse the routing API's 50-point limit.
func longVariantDocument(t *testing.T, count int) json.RawMessage {
	t.Helper()
	var doc map[string]any
	if err := json.Unmarshal([]byte(canonicalGraphFixture), &doc); err != nil {
		t.Fatal(err)
	}
	var waypoints, segments []any
	var ids []string
	var traversal []any
	for i := 0; i < count; i++ {
		id := fmt.Sprintf("w%d", i)
		ids = append(ids, id)
		position := map[string]any{"longitude": -80 + float64(i)*.001, "latitude": 43}
		waypoints = append(waypoints, map[string]any{"id": id, "coordinate": position})
		if i == 0 {
			continue
		}
		segmentID := fmt.Sprintf("s%d", i)
		previous := waypoints[i-1].(map[string]any)["coordinate"]
		segments = append(segments, map[string]any{"id": segmentID, "startWaypointId": ids[i-1], "endWaypointId": id, "geometry": map[string]any{"type": "LineString", "coordinates": []any{previous, position}}})
		traversal = append(traversal, map[string]any{"segmentId": segmentID, "direction": "forward"})
	}
	doc["variantNetwork"] = map[string]any{"waypoints": waypoints, "segments": segments}
	doc["variants"] = []any{
		map[string]any{"id": "primary", "name": "Long original", "waypointIds": ids, "traversal": traversal, "sections": []any{}, "markers": []any{}},
		map[string]any{"id": "alternate", "name": "Short alternate", "sourceVariantId": "primary", "waypointIds": ids[:44], "traversal": traversal[:43], "sections": []any{}, "markers": []any{}},
	}
	encoded, err := json.Marshal(doc)
	if err != nil {
		t.Fatal(err)
	}
	return encoded
}

func TestMapperProjectionAcceptsCompleteVariantsAboveRoutingLimit(t *testing.T) {
	for _, count := range []int{51, MaxSavedRouteWaypoints} {
		projection, err := ProjectMapperDocument(longVariantDocument(t, count), "road")
		if err != nil || len(projection.waypoints) != count || len(projection.points) != count {
			t.Fatalf("%d-point route rejected: %v", count, err)
		}
	}
	if _, err := ProjectMapperDocument(longVariantDocument(t, MaxSavedRouteWaypoints+1), "road"); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("oversized route accepted: %v", err)
	}
}

func TestPostgresSaveKeepsLongOriginalAndShortAlternate(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	owner := dbtest.User(t, pool, "long-variant-"+dbtest.Unique(t)+"@example.test")
	projection, err := ProjectMapperDocument(longVariantDocument(t, 51), "road")
	if err != nil {
		t.Fatal(err)
	}
	service := NewService(NewPostgresStore(pool), nil)
	saved, err := service.SaveProjection(ctx, owner, projection, dbtest.UUID(t))
	if err != nil {
		t.Fatal(err)
	}
	loaded, err := service.Get(ctx, owner, saved.ID)
	if err != nil {
		t.Fatal(err)
	}
	var points []Point
	if err = json.Unmarshal(loaded.Waypoints, &points); err != nil || len(points) != 51 {
		t.Fatalf("original lost waypoints: %d %v", len(points), err)
	}
	alternate, err := loaded.WithVariant("alternate")
	if err != nil {
		t.Fatal(err)
	}
	if err = json.Unmarshal(alternate.Waypoints, &points); err != nil || len(points) != 44 {
		t.Fatalf("alternate lost waypoints: %d %v", len(points), err)
	}
}

func TestPlannedPlaceMetadataSurvivesCanonicalProjection(t *testing.T) {
	var document map[string]any
	if err := json.Unmarshal([]byte(canonicalGraphFixture), &document); err != nil {
		t.Fatal(err)
	}
	network := document["variantNetwork"].(map[string]any)
	waypoint := network["waypoints"].([]any)[0].(map[string]any)
	waypoint["name"] = "Corner Coffee"
	details := map[string]any{"placeKind": "cafe", "address": "12 Main St", "openingHours": []any{"Mon 08:00–16:00"}}
	waypoint["data"] = details
	raw, _ := json.Marshal(document)
	projection, err := ProjectMapperDocument(raw, "road")
	if err != nil {
		t.Fatal(err)
	}
	var saved RouteVariants
	if err := json.Unmarshal(projection.variants, &saved); err != nil {
		t.Fatal(err)
	}
	var restored map[string]any
	if err := json.Unmarshal(saved.MapperDocument, &restored); err != nil {
		t.Fatal(err)
	}
	point := restored["variantNetwork"].(map[string]any)["waypoints"].([]any)[0].(map[string]any)
	if point["name"] != "Corner Coffee" {
		t.Fatal("saved place name was lost")
	}
	before, _ := json.Marshal(details)
	after, _ := json.Marshal(point["data"])
	if string(before) != string(after) {
		t.Fatalf("saved place details changed: %s", after)
	}
}

func TestPlannedStopMetadataSurvivesMapperProjection(t *testing.T) {
	var document map[string]any
	if err := json.Unmarshal([]byte(canonicalGraphFixture), &document); err != nil {
		t.Fatal(err)
	}
	waypoints := document["variantNetwork"].(map[string]any)["waypoints"].([]any)
	stop := waypoints[0].(map[string]any)
	stop["name"] = "Corner Coffee"
	stop["data"] = map[string]any{"placeKind": "cafe", "placeSource": "osm", "address": "12 Main St", "openingHours": []string{"Mon 08:00–16:00"}}
	raw, _ := json.Marshal(document)
	projection, err := ProjectMapperDocument(raw, "road")
	if err != nil {
		t.Fatal(err)
	}
	var envelope RouteVariants
	if err = json.Unmarshal(projection.variants, &envelope); err != nil {
		t.Fatal(err)
	}
	var stored map[string]any
	if err = json.Unmarshal(envelope.MapperDocument, &stored); err != nil {
		t.Fatal(err)
	}
	restored := stored["variantNetwork"].(map[string]any)["waypoints"].([]any)[0].(map[string]any)
	if restored["name"] != "Corner Coffee" {
		t.Fatal("stop name lost")
	}
	data := restored["data"].(map[string]any)
	if data["placeKind"] != "cafe" || data["placeSource"] != "osm" || data["address"] != "12 Main St" || data["openingHours"].([]any)[0] != "Mon 08:00–16:00" {
		t.Fatalf("place metadata lost: %+v", data)
	}
}
