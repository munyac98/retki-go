package routes

import (
	"context"
	"encoding/json"
	"errors"
	"testing"

	"github.com/munyac98/retki-go/internal/dbtest"
)

func TestPostgresRoutesAreOwnerScopedUntilPublished(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	suffix := dbtest.Unique(t)
	owner := dbtest.User(t, pool, "owner-"+suffix+"@example.test")
	stranger := dbtest.User(t, pool, "stranger-"+suffix+"@example.test")
	store := NewPostgresStore(pool)
	service := NewService(store, nil)
	geometry := json.RawMessage(`[[24.94,60.17],[24.95,60.18]]`)
	draft := SavedRoute{Name: "Loop " + suffix, RideType: "road", Geometry: geometry, Waypoints: geometry, DistanceM: 1200}

	route, err := store.Create(ctx, owner, draft)
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if route.Revision != 1 || route.Published() || route.PublicURL != "" {
		t.Fatalf("created route = %#v, want unpublished revision 1", route)
	}
	if _, err := store.Get(ctx, stranger, route.ID); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger Get() error = %v, want ErrForbidden", err)
	}
	draft.Revision = 1
	if _, err := store.UpdateDrawn(ctx, stranger, route.ID, draft); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger UpdateDrawn() error = %v, want ErrForbidden", err)
	}
	if err := store.Archive(ctx, stranger, route.ID); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger Archive() error = %v, want ErrForbidden", err)
	}
	updated, err := store.UpdateDrawn(ctx, owner, route.ID, draft)
	if err != nil || updated.Revision != 2 {
		t.Fatalf("owner UpdateDrawn() = %#v, %v, want revision 2", updated, err)
	}
	if _, err := store.UpdateDrawn(ctx, owner, route.ID, draft); !errors.Is(err, ErrConflict) {
		t.Fatalf("stale UpdateDrawn() error = %v, want ErrConflict", err)
	}

	page, err := store.ListLibrary(ctx, owner, LibraryQuery{Search: suffix})
	if err != nil || len(page.Routes) != 1 || page.Routes[0].ID != route.ID {
		t.Fatalf("ListLibrary() = %#v, %v, want the owner's route", page, err)
	}
	if page, err := store.ListLibrary(ctx, stranger, LibraryQuery{Search: suffix}); err != nil || len(page.Routes) != 0 {
		t.Fatalf("stranger ListLibrary() = %#v, %v, want empty", page, err)
	}

	// Publishing assigns a slug once; the revision stays put so an open builder keeps saving.
	published, err := service.SetPublished(ctx, owner, route.ID, true)
	if err != nil {
		t.Fatalf("SetPublished(true) error = %v", err)
	}
	if published.Slug == "" || !published.Published() || published.PublicURL != "/r/"+published.Slug || published.Revision != 2 {
		t.Fatalf("published route = %#v, want slug, published_at, public URL and unchanged revision", published)
	}
	if _, err := service.SetPublished(ctx, stranger, route.ID, true); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger SetPublished() error = %v, want ErrForbidden", err)
	}
	public, err := store.GetPublicBySlug(ctx, published.Slug)
	if err != nil || public.ID != route.ID {
		t.Fatalf("GetPublicBySlug() = %#v, %v", public, err)
	}

	unpublished, err := service.SetPublished(ctx, owner, route.ID, false)
	if err != nil || unpublished.Published() || unpublished.Slug != published.Slug || unpublished.PublicURL != "" {
		t.Fatalf("unpublished route = %#v, %v, want slug kept but hidden", unpublished, err)
	}
	if _, err := store.GetPublicBySlug(ctx, published.Slug); !errors.Is(err, ErrForbidden) {
		t.Fatalf("GetPublicBySlug(unpublished) error = %v, want ErrForbidden", err)
	}
	republished, err := service.SetPublished(ctx, owner, route.ID, true)
	if err != nil || republished.Slug != published.Slug {
		t.Fatalf("republished route = %#v, %v, want the original slug", republished, err)
	}

	if err := store.Archive(ctx, owner, route.ID); err != nil {
		t.Fatalf("owner Archive() error = %v", err)
	}
	if _, err := store.GetPublicBySlug(ctx, published.Slug); !errors.Is(err, ErrForbidden) {
		t.Fatalf("GetPublicBySlug(archived) error = %v, want ErrForbidden", err)
	}
}

func TestPostgresCreateIsIdempotentPerCreationKey(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	suffix := dbtest.Unique(t)
	owner := dbtest.User(t, pool, "owner-"+suffix+"@example.test")
	store := NewPostgresStore(pool)
	geometry := json.RawMessage(`[[24.94,60.17],[24.95,60.18]]`)
	draft := SavedRoute{CreationKey: dbtest.UUID(t), Name: "Keyed " + suffix, RideType: "gravel", Geometry: geometry, Waypoints: geometry, DistanceM: 900}

	first, err := store.Create(ctx, owner, draft)
	if err != nil {
		t.Fatalf("first Create() error = %v", err)
	}
	again, err := store.Create(ctx, owner, draft)
	if err != nil || again.ID != first.ID {
		t.Fatalf("retried Create() = %#v, %v, want the same route", again, err)
	}
	draft.Name = "Changed " + suffix
	if _, err := store.Create(ctx, owner, draft); !errors.Is(err, ErrConflict) {
		t.Fatalf("Create() with reused key and new content error = %v, want ErrConflict", err)
	}
}
