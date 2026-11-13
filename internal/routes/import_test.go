package routes

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"strings"
	"sync"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/munyac98/retki-go/internal/dbtest"
)

const importGPX = `<gpx version="1.1"><trk><trkseg><trkpt lat="60" lon="24"><ele>0</ele></trkpt><trkpt lat="60.01" lon="24.01"><ele>20</ele></trkpt><trkpt lat="60.02" lon="24.02"><ele>10</ele></trkpt></trkseg></trk></gpx>`

func TestGPXImportPreservesGeometryAndElevation(t *testing.T) {
	route, err := PrepareImport("Strava loop", "gravel", []byte(importGPX), "6e81f719-4b7f-45af-a540-2b3bf4fc27d3")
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
	first, _, err := storeImportFixture(ctx, pool, owner, "Imported route", "road", []byte(importGPX), key)
	if err != nil {
		t.Fatal(err)
	}
	again, _, err := storeImportFixture(ctx, pool, owner, "Imported route", "road", []byte(importGPX), key)
	if err != nil || again.ID != first.ID {
		t.Fatalf("duplicate retry created another route: %v", err)
	}
	if _, err = service.Get(ctx, other, first.ID); err == nil {
		t.Fatal("other user accessed private import")
	}
}

func TestPostgresSyncRecognisesLegacyImportAndPreservesEdits(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	owner := dbtest.User(t, pool, "legacy-import-"+dbtest.Unique(t)+"@example.test")
	other := dbtest.User(t, pool, "legacy-other-"+dbtest.Unique(t)+"@example.test")
	service := NewService(NewPostgresStore(pool), nil)
	legacy, _, err := storeImportFixture(ctx, pool, owner, "Old import", "road", []byte(importGPX), dbtest.UUID(t))
	if err != nil {
		t.Fatal(err)
	}
	// Editing the original must not make sync replace its settings or variants.
	_, err = pool.Exec(ctx, `UPDATE routes SET annotations='{"version":1,"markers":[]}'::jsonb WHERE id=$1`, legacy.ID)
	if err != nil {
		t.Fatal(err)
	}
	original, err := service.Get(ctx, owner, legacy.ID)
	if err != nil {
		t.Fatal(err)
	}
	key := "71190ca5-a6ef-56b5-9d07-055921e5b432"
	var wg sync.WaitGroup
	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			got, existing, err := storeImportFixture(ctx, pool, owner, "Old import", "road", []byte(importGPX), key)
			if err != nil || !existing || got.ID != legacy.ID || got.Revision != original.Revision || !bytes.Equal(got.Annotations, original.Annotations) {
				t.Errorf("sync failed to keep original: %+v %v", got, err)
			}
		}()
	}
	wg.Wait()
	var count int
	if err = pool.QueryRow(ctx, "SELECT count(*) FROM routes WHERE owner_id=$1", owner).Scan(&count); err != nil || count != 1 {
		t.Fatalf("sync created duplicates: %d %v", count, err)
	}
	var storedKey string
	if err = pool.QueryRow(ctx, "SELECT creation_key::text FROM routes WHERE id=$1", legacy.ID).Scan(&storedKey); err != nil || storedKey != key {
		t.Fatalf("source key not adopted: %s %v", storedKey, err)
	}
	// Identical routes owned by another user must stay separate.
	stranger, _, err := storeImportFixture(ctx, pool, other, "Old import", "road", []byte(importGPX), key)
	if err != nil || stranger.ID == legacy.ID {
		t.Fatalf("cross-user import: %+v %v", stranger, err)
	}
	// A route with the same title but a different path must stay separate.
	different := strings.ReplaceAll(importGPX, `lon="24.01"`, `lon="24.015"`)
	changed, _, err := storeImportFixture(ctx, pool, owner, "Old import", "road", []byte(different), "16b5d389-7b01-5f33-b5eb-77ccf7218acc")
	if err != nil || changed.ID == legacy.ID {
		t.Fatalf("different path was merged: %+v %v", changed, err)
	}
}

func TestPostgresSyncDoesNotRestoreDeletedImports(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	owner := dbtest.User(t, pool, "deleted-import-"+dbtest.Unique(t)+"@example.test")
	service := NewService(NewPostgresStore(pool), nil)
	key := "d7f2096b-e827-51a8-b7b7-d2b4dd99a305"
	first, _, err := storeImportFixture(ctx, pool, owner, "Deleted", "road", []byte(importGPX), key)
	if err != nil {
		t.Fatal(err)
	}
	if err = service.Archive(ctx, owner, first.ID); err != nil {
		t.Fatal(err)
	}
	if _, _, err = storeImportFixture(ctx, pool, owner, "Deleted", "road", []byte(importGPX), key); !errors.Is(err, ErrConflict) {
		t.Fatalf("deleted import retried: %v", err)
	}
	var count int
	if err = pool.QueryRow(ctx, "SELECT count(*) FROM routes WHERE owner_id=$1", owner).Scan(&count); err != nil || count != 1 {
		t.Fatalf("deleted route duplicated: %d %v", count, err)
	}
}

// Exercise the production prepare/save primitives without retaining an unused
// service API just for fixtures. The caller's transaction is the import boundary.
func storeImportFixture(ctx context.Context, pool *pgxpool.Pool, owner, name, rideType string, data []byte, key string) (SavedRoute, bool, error) {
	prepared, err := PrepareImport(name, rideType, data, key)
	if err != nil {
		return SavedRoute{}, false, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return SavedRoute{}, false, err
	}
	defer tx.Rollback(ctx)
	saved, existing, err := CreateImportedTx(ctx, tx, owner, prepared)
	if err != nil {
		return SavedRoute{}, false, err
	}
	if err = tx.Commit(ctx); err != nil {
		return SavedRoute{}, false, err
	}
	return saved, existing, nil
}
