package routes

import (
	"encoding/json"
	"errors"
	"testing"
)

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
	if err := json.Unmarshal(projection.Variants, &envelope); err != nil {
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
	if !projection.Points[0].hasElevation || projection.Points[0].Elevation != 0 {
		t.Fatal("measured sea level must survive projection")
	}
	geometry, _ := encodeGeometry(projection.Points)
	route := SavedRoute{Name: projection.Name, RideType: projection.RideType, Geometry: geometry, Variants: projection.Variants}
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
	if err := json.Unmarshal(projection.Annotations, &annotations); err != nil {
		t.Fatal(err)
	}
	if len(annotations.Markers) != 1 || annotations.Markers[0].Type != "WATER" {
		t.Fatal("primary annotations must survive a different active variant")
	}
}

func TestCanonicalEnvelopeRejectsIndependentGeometry(t *testing.T) {
	projection, err := ProjectMapperDocument(json.RawMessage(canonicalGraphFixture), "road")
	if err != nil {
		t.Fatal(err)
	}
	points := append([]Point(nil), projection.Points...)
	points[0].Longitude += 1
	_, err = normalizeVariants([]json.RawMessage{projection.Variants}, projection.Name, projection.RideType, points, projection.Waypoints, projection.Annotations)
	if !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("independent geometry accepted: %v", err)
	}
}
