package routes

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"sync"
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

	route, err := store.Create(ctx, Owner{UserID: owner}, draft)
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if route.Revision != 1 || route.Published() || route.PublicURL != "" {
		t.Fatalf("created route = %#v, want unpublished revision 1", route)
	}
	if _, err := store.Get(ctx, Owner{UserID: stranger}, route.ID); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger Get() error = %v, want ErrForbidden", err)
	}
	draft.Revision = 1
	if _, err := store.UpdateDrawn(ctx, Owner{UserID: stranger}, route.ID, draft); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger UpdateDrawn() error = %v, want ErrForbidden", err)
	}
	if err := store.Archive(ctx, Owner{UserID: stranger}, route.ID); !errors.Is(err, ErrForbidden) {
		t.Fatalf("stranger Archive() error = %v, want ErrForbidden", err)
	}
	updated, err := store.UpdateDrawn(ctx, Owner{UserID: owner}, route.ID, draft)
	if err != nil || updated.Revision != 2 {
		t.Fatalf("owner UpdateDrawn() = %#v, %v, want revision 2", updated, err)
	}
	if _, err := store.UpdateDrawn(ctx, Owner{UserID: owner}, route.ID, draft); !errors.Is(err, ErrConflict) {
		t.Fatalf("stale UpdateDrawn() error = %v, want ErrConflict", err)
	}

	page, err := store.ListLibrary(ctx, Owner{UserID: owner}, LibraryQuery{Search: suffix})
	if err != nil || len(page.Routes) != 1 || page.Routes[0].ID != route.ID {
		t.Fatalf("ListLibrary() = %#v, %v, want the owner's route", page, err)
	}
	if page, err := store.ListLibrary(ctx, Owner{UserID: stranger}, LibraryQuery{Search: suffix}); err != nil || len(page.Routes) != 0 {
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

	if err := store.Archive(ctx, Owner{UserID: owner}, route.ID); err != nil {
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

	first, err := store.Create(ctx, Owner{UserID: owner}, draft)
	if err != nil {
		t.Fatalf("first Create() error = %v", err)
	}
	again, err := store.Create(ctx, Owner{UserID: owner}, draft)
	if err != nil || again.ID != first.ID {
		t.Fatalf("retried Create() = %#v, %v, want the same route", again, err)
	}
	draft.Name = "Changed " + suffix
	if _, err := store.Create(ctx, Owner{UserID: owner}, draft); !errors.Is(err, ErrConflict) {
		t.Fatalf("Create() with reused key and new content error = %v, want ErrConflict", err)
	}
}

// A draft keeps its creation key in browser storage across sign-in and sign-out,
// so one key can end up on both an account route and a guest route. Claiming
// must still succeed, or every later sign-in from that browser fails.
func TestPostgresClaimGuestRoutesWithReusedCreationKey(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	suffix := dbtest.Unique(t)
	owner := dbtest.User(t, pool, "claim-"+suffix+"@example.test")
	store := NewPostgresStore(pool)
	geometry := json.RawMessage(`[[24.94,60.17],[24.95,60.18]]`)
	key := dbtest.UUID(t)
	hash := sha256.Sum256([]byte("claim-guest-" + suffix))
	guest := Owner{GuestHash: hash[:]}
	t.Cleanup(func() { pool.Exec(ctx, `DELETE FROM routes WHERE guest_owner_hash=$1`, guest.GuestHash) })

	account, err := store.Create(ctx, Owner{UserID: owner}, SavedRoute{CreationKey: key, Name: "Account " + suffix, RideType: "road", Geometry: geometry, Waypoints: geometry, DistanceM: 900})
	if err != nil {
		t.Fatal(err)
	}
	guestRoute, err := store.Create(ctx, guest, SavedRoute{CreationKey: key, Name: "Guest " + suffix, RideType: "road", Geometry: geometry, Waypoints: geometry, DistanceM: 900})
	if err != nil {
		t.Fatal(err)
	}
	if err := store.ClaimGuestRoutes(ctx, guest.GuestHash, owner); err != nil {
		t.Fatalf("ClaimGuestRoutes() error = %v", err)
	}
	for _, id := range []string{account.ID, guestRoute.ID} {
		if _, err := store.Get(ctx, Owner{UserID: owner}, id); err != nil {
			t.Fatalf("route %s not in account after claim: %v", id, err)
		}
	}
	// The account's own key still makes its first save idempotent.
	again, err := store.Create(ctx, Owner{UserID: owner}, SavedRoute{CreationKey: key, Name: "Account " + suffix, RideType: "road", Geometry: geometry, Waypoints: geometry, DistanceM: 900})
	if err != nil || again.ID != account.ID {
		t.Fatalf("retried account save = %v, %v, want %s", again.ID, err, account.ID)
	}
}

// A guest save still in flight when its browser signs in must not end up owned
// by the guest cookie the sign-in just deleted.
func TestPostgresGuestSaveAfterClaimLandsInAccount(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	suffix := dbtest.Unique(t)
	owner := dbtest.User(t, pool, "late-save-"+suffix+"@example.test")
	store := NewPostgresStore(pool)
	geometry := json.RawMessage(`[[24.94,60.17],[24.95,60.18]]`)
	hash := sha256.Sum256([]byte("late-guest-" + suffix))
	guest := Owner{GuestHash: hash[:]}
	t.Cleanup(func() {
		pool.Exec(ctx, `DELETE FROM routes WHERE guest_owner_hash=$1`, guest.GuestHash)
		pool.Exec(ctx, `DELETE FROM guest_claims WHERE guest_owner_hash=$1`, guest.GuestHash)
	})
	draft := func(name string) SavedRoute {
		return SavedRoute{CreationKey: dbtest.UUID(t), Name: name + " " + suffix, RideType: "road", Geometry: geometry, Waypoints: geometry, DistanceM: 900}
	}

	if err := store.ClaimGuestRoutes(ctx, guest.GuestHash, owner); err != nil {
		t.Fatal(err)
	}
	late, err := store.Create(ctx, guest, draft("Late"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := store.Get(ctx, Owner{UserID: owner}, late.ID); err != nil {
		t.Fatalf("save committed after the claim is not in the account: %v", err)
	}

	// Long after sign-in, a guest cookie with this value is an ordinary guest again.
	if _, err := pool.Exec(ctx, `UPDATE guest_claims SET claimed_at=now()-interval '1 hour' WHERE guest_owner_hash=$1`, guest.GuestHash); err != nil {
		t.Fatal(err)
	}
	later, err := store.Create(ctx, guest, draft("Later"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := store.Get(ctx, guest, later.ID); err != nil {
		t.Fatalf("save after the claim window left the guest: %v", err)
	}
}

func TestPostgresConcurrentGuestSaveAndClaimLeaveNoOrphans(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	suffix := dbtest.Unique(t)
	owner := dbtest.User(t, pool, "race-"+suffix+"@example.test")
	store := NewPostgresStore(pool)
	geometry := json.RawMessage(`[[24.94,60.17],[24.95,60.18]]`)
	for attempt := range 20 {
		hash := sha256.Sum256([]byte(fmt.Sprintf("race-guest-%s-%d", suffix, attempt)))
		guest := Owner{GuestHash: hash[:]}
		t.Cleanup(func() {
			pool.Exec(ctx, `DELETE FROM routes WHERE guest_owner_hash=$1`, guest.GuestHash)
			pool.Exec(ctx, `DELETE FROM guest_claims WHERE guest_owner_hash=$1`, guest.GuestHash)
		})
		var wait sync.WaitGroup
		errs := make([]error, 2)
		wait.Go(func() {
			_, errs[0] = store.Create(ctx, guest, SavedRoute{CreationKey: dbtest.UUID(t), Name: "Race " + suffix, RideType: "road", Geometry: geometry, Waypoints: geometry, DistanceM: 900})
		})
		wait.Go(func() { errs[1] = store.ClaimGuestRoutes(ctx, guest.GuestHash, owner) })
		wait.Wait()
		if err := errors.Join(errs...); err != nil {
			t.Fatal(err)
		}
		var orphans int
		if err := pool.QueryRow(ctx, `SELECT count(*) FROM routes WHERE guest_owner_hash=$1`, guest.GuestHash).Scan(&orphans); err != nil {
			t.Fatal(err)
		}
		if orphans != 0 {
			t.Fatalf("attempt %d: %d guest route(s) left behind by a claimed cookie", attempt, orphans)
		}
	}
}

func TestPostgresLibraryCountsFilteredPagesAndClampsMissingPages(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	owner := dbtest.User(t, pool, "paging-"+dbtest.Unique(t)+"@example.test")
	stranger := dbtest.User(t, pool, "paging-other-"+dbtest.Unique(t)+"@example.test")
	_, err := pool.Exec(ctx, `INSERT INTO routes(owner_id,name,ride_type,distance_m,elevation_gain_m,deleted_at)
 SELECT $1,'Batch '||n,CASE WHEN n%2=0 THEN 'gravel' ELSE 'road' END,n*1000,n*10,CASE WHEN n=26 THEN now() END FROM generate_series(1,26) AS n`, owner)
	if err != nil {
		t.Fatal(err)
	}
	_, err = pool.Exec(ctx, `INSERT INTO routes(owner_id,name,ride_type,distance_m,elevation_gain_m) VALUES($1,'Batch other','road',10000,100)`, stranger)
	if err != nil {
		t.Fatal(err)
	}
	store := NewPostgresStore(pool)
	cases := []struct {
		query                        LibraryQuery
		total, pages, current, shown int
		next                         bool
	}{
		{LibraryQuery{Sort: "climbing"}, 25, 3, 1, 12, true},
		{LibraryQuery{Page: 2}, 25, 3, 2, 12, true},
		{LibraryQuery{Page: 3}, 25, 3, 3, 1, false},
		{LibraryQuery{Page: 99}, 25, 3, 3, 1, false},
		{LibraryQuery{MinKM: 5, MaxKM: 20}, 16, 2, 1, 12, true},
		{LibraryQuery{MinKM: 5, MaxKM: 20, Activity: "gravel"}, 8, 1, 1, 8, false},
		{LibraryQuery{Search: "no match", Page: 99}, 0, 1, 1, 0, false},
	}
	for _, item := range cases {
		page, err := store.ListLibrary(ctx, Owner{UserID: owner}, item.query)
		if err != nil {
			t.Fatal(err)
		}
		if page.Total != item.total || page.TotalPages() != item.pages || page.Query.Page != item.current || len(page.Routes) != item.shown || page.HasNext != item.next {
			t.Fatalf("query %+v: total=%d pages=%d current=%d shown=%d next=%v", item.query, page.Total, page.TotalPages(), page.Query.Page, len(page.Routes), page.HasNext)
		}
	}
}
