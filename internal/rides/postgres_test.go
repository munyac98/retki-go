package rides

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/dbtest"
)

type rideFixture struct {
	store                           *PostgresStore
	ride                            Ride
	owner, manager, stranger, admin string
}

func newRideFixture(t *testing.T) rideFixture {
	t.Helper()
	pool := dbtest.Open(t)
	suffix := dbtest.Unique(t)
	fixture := rideFixture{
		store:    NewPostgresStore(pool),
		owner:    dbtest.User(t, pool, "owner-"+suffix+"@example.test", false),
		manager:  dbtest.User(t, pool, "manager-"+suffix+"@example.test", false),
		stranger: dbtest.User(t, pool, "stranger-"+suffix+"@example.test", false),
		admin:    dbtest.User(t, pool, "admin-"+suffix+"@example.test", true),
	}
	ctx := context.Background()
	ride, err := fixture.store.Create(ctx, fixture.owner, "access-"+suffix, CreateInput{Name: "Access " + suffix, Visibility: VisibilityPrivate})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	fixture.ride = ride
	if err := fixture.store.InviteManager(ctx, fixture.owner, ride.ID, "manager-"+suffix+"@example.test", false); err != nil {
		t.Fatalf("InviteManager() error = %v", err)
	}
	if err := fixture.store.AcceptInvites(ctx, fixture.manager, "manager-"+suffix+"@example.test"); err != nil {
		t.Fatalf("AcceptInvites() error = %v", err)
	}
	return fixture
}

func TestPostgresRideAccessIsScopedToOwnersManagersAndAdmins(t *testing.T) {
	fixture := newRideFixture(t)
	ctx := context.Background()
	rideID := fixture.ride.ID
	update := CreateInput{Name: fixture.ride.Name, Visibility: VisibilityPrivate}
	date := DateInput{Name: "Morning ride", Date: time.Now().AddDate(0, 0, 7).Format("2006-01-02"), StartTime: "08:00", Timezone: "UTC", Status: "scheduled",
		RideTypes: []string{"road"}, DropPolicy: "regroup"}
	link := RideLinkInput{Label: "Sign up", URL: "https://example.test/sign-up", Type: "registration"}

	for _, viewer := range []struct {
		name    string
		userID  string
		admin   bool
		allowed bool
	}{
		{"owner", fixture.owner, false, true},
		{"manager", fixture.manager, false, true},
		{"admin", fixture.admin, true, true},
		{"stranger", fixture.stranger, false, false},
		{"stranger claiming admin role without the flag", fixture.admin, false, false},
	} {
		t.Run(viewer.name, func(t *testing.T) {
			checks := map[string]error{}
			_, checks["GetForUser"] = fixture.store.GetForUser(ctx, viewer.userID, rideID, viewer.admin)
			_, checks["Update"] = fixture.store.Update(ctx, viewer.userID, rideID, update, viewer.admin)
			_, checks["CreateDate"] = fixture.store.CreateDate(ctx, viewer.userID, rideID, date, viewer.admin)
			_, checks["CreateLink"] = fixture.store.CreateLink(ctx, viewer.userID, rideID, link, viewer.admin)
			for operation, err := range checks {
				if viewer.allowed && err != nil {
					t.Errorf("%s() error = %v, want allowed", operation, err)
				}
				if !viewer.allowed && !errors.Is(err, ErrForbidden) {
					t.Errorf("%s() error = %v, want ErrForbidden", operation, err)
				}
			}
			// Lists filter by access rather than failing, so outsiders see nothing.
			dates, err := fixture.store.ListDates(ctx, viewer.userID, rideID, viewer.admin)
			if err != nil || (len(dates) == 0) == viewer.allowed {
				t.Errorf("ListDates() = %d dates, %v; allowed %v", len(dates), err, viewer.allowed)
			}
		})
	}
}

func TestPostgresOnlyOwnersAndAdminsControlRideAccess(t *testing.T) {
	fixture := newRideFixture(t)
	ctx := context.Background()

	if _, err := fixture.store.AccessForUser(ctx, fixture.manager, fixture.ride.ID, false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("manager AccessForUser() error = %v, want ErrForbidden", err)
	}
	if err := fixture.store.InviteManager(ctx, fixture.manager, fixture.ride.ID, "friend@example.test", false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("manager InviteManager() error = %v, want ErrForbidden", err)
	}
	if err := fixture.store.RemoveManager(ctx, fixture.manager, fixture.ride.ID, fixture.manager, false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("manager RemoveManager() error = %v, want ErrForbidden", err)
	}
	if err := fixture.store.Archive(ctx, fixture.manager, fixture.ride.ID, false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("manager Archive() error = %v, want ErrForbidden", err)
	}
	if err := fixture.store.Archive(ctx, fixture.owner, fixture.ride.ID, false); err != nil {
		t.Fatalf("owner Archive() error = %v", err)
	}
	if _, err := fixture.store.GetForUser(ctx, fixture.owner, fixture.ride.ID, false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("GetForUser(archived) error = %v, want ErrForbidden", err)
	}
}

func TestPostgresPrivateRidesStayOffPublicPages(t *testing.T) {
	fixture := newRideFixture(t)
	ctx := context.Background()
	slug := fixture.ride.Slug

	for _, viewer := range []string{"", fixture.stranger} {
		if _, err := fixture.store.GetPublicBySlug(ctx, slug, viewer, false); !errors.Is(err, ErrForbidden) {
			t.Fatalf("GetPublicBySlug(private, viewer %q) error = %v, want ErrForbidden", viewer, err)
		}
	}
	for _, viewer := range []string{fixture.owner, fixture.manager} {
		if _, err := fixture.store.GetPublicBySlug(ctx, slug, viewer, false); err != nil {
			t.Fatalf("GetPublicBySlug(private, organizer) error = %v", err)
		}
	}

	if _, err := fixture.store.Update(ctx, fixture.owner, fixture.ride.ID, CreateInput{Name: fixture.ride.Name, Visibility: VisibilityUnlisted}, false); err != nil {
		t.Fatalf("Update(unlisted) error = %v", err)
	}
	if _, err := fixture.store.GetPublicBySlug(ctx, slug, "", false); err != nil {
		t.Fatalf("GetPublicBySlug(unlisted, anonymous) error = %v", err)
	}
	if _, err := fixture.store.Update(ctx, fixture.owner, fixture.ride.ID, CreateInput{Name: fixture.ride.Name, Visibility: VisibilityPrivate}, false); err != nil {
		t.Fatalf("Update(private) error = %v", err)
	}
	if _, err := fixture.store.GetPublicBySlug(ctx, slug, "", false); !errors.Is(err, ErrForbidden) {
		t.Fatalf("GetPublicBySlug(made private again) error = %v, want ErrForbidden", err)
	}
}
