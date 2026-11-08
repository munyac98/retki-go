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
