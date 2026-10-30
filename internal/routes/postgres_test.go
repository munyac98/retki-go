package routes

import (
	"context"
	"encoding/json"
	"errors"
	"testing"

	"github.com/munyac98/retki-go/internal/dbtest"
)

func TestPostgresPrivateRouteGeometryIsNotDownloadable(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	suffix := dbtest.Unique(t)
	owner := dbtest.User(t, pool, "owner-"+suffix+"@example.test", false)
	stranger := dbtest.User(t, pool, "stranger-"+suffix+"@example.test", false)
	var rideID, rideSlug string
	if err := pool.QueryRow(ctx, `
		INSERT INTO rides (owner_id, name, slug, visibility) VALUES ($1, 'Private route', $2, 'private')
		RETURNING id::text, slug
	`, owner, "private-route-"+suffix).Scan(&rideID, &rideSlug); err != nil {
		t.Fatalf("create ride: %v", err)
	}
	store := NewPostgresStore(pool)
	geometry := json.RawMessage(`[[24.94,60.17],[24.95,60.18]]`)
	draft := SavedRoute{Name: "Loop", RideType: "road", SourceType: "drawn", Geometry: geometry, Waypoints: geometry, DistanceM: 1200}

	if _, err := store.Create(ctx, stranger, rideID, draft, false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger Create() error = %v, want ErrForbidden", err)
	}
	route, err := store.Create(ctx, owner, rideID, draft, false)
	if err != nil {
		t.Fatalf("owner Create() error = %v", err)
	}
	if _, err := store.UpdateDrawn(ctx, stranger, rideID, route.ID, draft, false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger UpdateDrawn() error = %v, want ErrForbidden", err)
	}
	if err := store.Archive(ctx, stranger, rideID, route.ID, false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger Archive() error = %v, want ErrForbidden", err)
	}

	for _, viewer := range []string{"", stranger} {
		if _, err := store.GetForDownload(ctx, viewer, rideSlug, route.ID, false); !errors.Is(err, ErrForbidden) {
			t.Fatalf("GetForDownload(private, viewer %q) error = %v, want ErrForbidden", viewer, err)
		}
	}
	if _, err := store.GetForDownload(ctx, owner, rideSlug, route.ID, false); err != nil {
		t.Fatalf("owner GetForDownload() error = %v", err)
	}

	if _, err := pool.Exec(ctx, `UPDATE rides SET visibility = 'public', published_at = now() WHERE id = $1`, rideID); err != nil {
		t.Fatalf("publish ride: %v", err)
	}
	if _, err := store.GetForDownload(ctx, "", rideSlug, route.ID, false); err != nil {
		t.Fatalf("GetForDownload(published, anonymous) error = %v", err)
	}
}

func TestPostgresPlanningSeedsRespectPrivateAndDeletedRoutes(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	suffix := dbtest.Unique(t)
	owner := dbtest.User(t, pool, "plan-owner-"+suffix+"@example.test", false)
	stranger := dbtest.User(t, pool, "plan-viewer-"+suffix+"@example.test", false)
	var rideID string
	if err := pool.QueryRow(ctx, `INSERT INTO rides(owner_id,name,slug,visibility) VALUES($1,'Planning fixture',$2,'private') RETURNING id::text`, owner, "plan-"+suffix).Scan(&rideID); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_, _ = pool.Exec(context.Background(), `DELETE FROM rides WHERE id=$1`, rideID)
		_, _ = pool.Exec(context.Background(), `DELETE FROM users WHERE id=ANY($1::uuid[])`, []string{owner, stranger})
	})
	store := NewPostgresStore(pool)
	geometry := json.RawMessage(`[[137.123456,-24.654321],[137.133456,-24.654321],[137.133456,-24.644321],[137.123456,-24.644321],[137.123456,-24.654321]]`)
	route, err := store.Create(ctx, owner, rideID, SavedRoute{Name: "Private seed", RideType: "road", SourceType: "drawn", Geometry: geometry, Waypoints: geometry, DistanceM: 3800}, false)
	if err != nil {
		t.Fatal(err)
	}
	input := PlanRequest{Start: &Point{Longitude: 137.123456, Latitude: -24.654321}, DistanceKM: 5, RideType: "road"}
	// Keep the request in the query's distance window while checking privacy.
	if _, err := pool.Exec(ctx, `UPDATE saved_routes SET distance_m=5000 WHERE id=$1`, route.ID); err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct {
		user string
		want int
	}{{owner, 1}, {stranger, 0}} {
		result, err := store.PlanSources(ctx, tc.user, input)
		if err != nil || len(result) != tc.want {
			t.Fatalf("private source user=%s count=%d err=%v", tc.user, len(result), err)
		}
	}
	if _, err := pool.Exec(ctx, `UPDATE rides SET visibility='public' WHERE id=$1`, rideID); err != nil {
		t.Fatal(err)
	}
	hidden, err := store.PlanSources(ctx, stranger, input)
	if err != nil || len(hidden) != 0 {
		t.Fatal("unpublished public ride leaked")
	}
	if _, err := pool.Exec(ctx, `UPDATE rides SET visibility='public',published_at=now() WHERE id=$1`, rideID); err != nil {
		t.Fatal(err)
	}
	result, err := store.PlanSources(ctx, stranger, input)
	if err != nil || len(result) != 1 {
		t.Fatalf("public seed unavailable: %v %v", result, err)
	}
	if _, err := pool.Exec(ctx, `UPDATE saved_routes SET deleted_at=now() WHERE id=$1`, route.ID); err != nil {
		t.Fatal(err)
	}
	result, err = store.PlanSources(ctx, owner, input)
	if err != nil || len(result) != 0 {
		t.Fatal("deleted route reused")
	}
}
