package routes

import (
	"context"
	"encoding/json"
	"strings"
	"testing"

	"github.com/munyac98/retki-go/internal/dbtest"
)

const importGPX = `<gpx version="1.1"><trk><trkseg><trkpt lat="60" lon="24"><ele>0</ele></trkpt><trkpt lat="60.01" lon="24.01"><ele>20</ele></trkpt><trkpt lat="60.02" lon="24.02"><ele>10</ele></trkpt></trkseg></trk></gpx>`

func TestGPXImportPreservesGeometryAndElevation(t *testing.T) {
	store := &routeStoreStub{}
	service := NewService(store, nil)
	route, err := service.ImportGPX(context.Background(), "owner", "Strava loop", "gravel", []byte(importGPX), "6e81f719-4b7f-45af-a540-2b3bf4fc27d3")
	if err != nil {
		t.Fatal(err)
	}
	var geometry [][]float64
	if err = json.Unmarshal(route.Geometry, &geometry); err != nil {
		t.Fatal(err)
	}
	if len(geometry) != 3 || len(geometry[0]) != 3 || geometry[0][2] != 0 || geometry[1][0] != 24.01 || geometry[1][2] != 20 {
		t.Fatalf("geometry changed: %v", geometry)
	}
	if route.RideType != "gravel" || route.Name != "Strava loop" || route.ElevationGainM != 20 {
		t.Fatalf("wrong imported metadata: %+v", route)
	}
	_, exported, err := GPX(route, "")
	if err != nil || !strings.Contains(string(exported), "24.01") {
		t.Fatalf("GPX re-export: %s %v", exported, err)
	}
}
func TestGPXImportRejectsDisconnectedOrInvalidGeometry(t *testing.T) {
	for _, data := range []string{
		`<gpx><trk><trkseg><trkpt lat="60" lon="24"/></trkseg><trkseg><trkpt lat="61" lon="25"/></trkseg></trk></gpx>`,
		`<gpx><trk><trkseg><trkpt lat="NaN" lon="24"/><trkpt lat="60" lon="24"/></trkseg></trk></gpx>`,
		`<gpx><trk><trkseg><trkpt lat="60" lon="24"><ele>NaN</ele></trkpt><trkpt lat="60" lon="24"/></trkseg></trk></gpx>`,
		`<html>Not a route</html>`,
	} {
		if _, err := importPoints([]byte(data)); err == nil {
			t.Fatalf("accepted invalid GPX: %s", data)
		}
	}
}
func TestPostgresGPXImportRetriesAreIdempotentAndUserScoped(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	owner := dbtest.User(t, pool, "import-"+dbtest.Unique(t)+"@example.test")
	other := dbtest.User(t, pool, "other-import-"+dbtest.Unique(t)+"@example.test")
	service := NewService(NewPostgresStore(pool), nil)
	key := dbtest.UUID(t)
	first, err := service.ImportGPX(ctx, owner, "Imported route", "road", []byte(importGPX), key)
	if err != nil {
		t.Fatal(err)
	}
	again, err := service.ImportGPX(ctx, owner, "Imported route", "road", []byte(importGPX), key)
	if err != nil || again.ID != first.ID {
		t.Fatalf("duplicate retry created another route: %v", err)
	}
	if _, err = service.Get(ctx, other, first.ID); err == nil {
		t.Fatal("other user accessed private import")
	}
}
