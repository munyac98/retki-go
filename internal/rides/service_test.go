package rides

import (
	"context"
	"errors"
	"math"
	"testing"
	"time"
)

type rideStoreStub struct {
	createCalls    []string
	updateInput    CreateInput
	dateInput      DateInput
	archivedID     string
	archivedDateID string
	publicFilter   PublicFilter
}

func (*rideStoreStub) ListForUser(context.Context, string, bool) ([]Ride, error) { return nil, nil }
func (store *rideStoreStub) Create(_ context.Context, _ string, candidate string, input CreateInput) (Ride, error) {
	store.createCalls = append(store.createCalls, candidate)
	if len(store.createCalls) == 1 {
		return Ride{}, ErrSlugCollision
	}
	return Ride{Name: input.Name, Slug: candidate}, nil
}
func (*rideStoreStub) GetForUser(context.Context, string, string, bool) (Ride, error) {
	return Ride{}, nil
}
func (store *rideStoreStub) Update(_ context.Context, _, _ string, input CreateInput, _ bool) (Ride, error) {
	store.updateInput = input
	return Ride{Name: input.Name, City: input.City, Description: input.Description, Visibility: input.Visibility}, nil
}
func (store *rideStoreStub) Archive(_ context.Context, _, rideID string, _ bool) error {
	store.archivedID = rideID
	return nil
}
func (store *rideStoreStub) ArchiveDate(_ context.Context, _, _, dateID string, _ bool) error {
	store.archivedDateID = dateID
	return nil
}
func (*rideStoreStub) AccessForUser(context.Context, string, string, bool) (Access, error) {
	return Access{}, nil
}
func (*rideStoreStub) InviteManager(context.Context, string, string, string, bool) error { return nil }
func (*rideStoreStub) RemoveManager(context.Context, string, string, string, bool) error { return nil }
func (*rideStoreStub) CancelInvite(context.Context, string, string, string, bool) error  { return nil }
func (*rideStoreStub) AcceptInvites(context.Context, string, string) error               { return nil }
func (*rideStoreStub) ListDates(context.Context, string, string, bool) ([]RideDate, error) {
	return nil, nil
}
func (store *rideStoreStub) CreateDate(_ context.Context, _, _ string, input DateInput, _ bool) (RideDate, error) {
	store.dateInput = input
	return RideDate{Name: input.Name}, nil
}
func (*rideStoreStub) GetDate(context.Context, string, string, string, bool) (RideDate, error) {
	return RideDate{}, nil
}
func (*rideStoreStub) UpdateDate(context.Context, string, string, string, DateInput, bool) (RideDate, error) {
	return RideDate{}, nil
}
func (store *rideStoreStub) ListPublic(_ context.Context, filter PublicFilter) ([]PublicRide, error) {
	store.publicFilter = filter
	return nil, nil
}
func (*rideStoreStub) GetPublicBySlug(context.Context, string, string, bool, ...PublicDateQuery) (PublicRide, error) {
	return PublicRide{}, nil
}
func (*rideStoreStub) ListPublicDates(context.Context, time.Time, time.Time, int) ([]RideDate, error) {
	return nil, nil
}
func (*rideStoreStub) HasCompleteUpcomingDate(context.Context, string) (bool, error) {
	return true, nil
}

func TestCreateRetriesSlugCollision(t *testing.T) {
	store := &rideStoreStub{}
	service := NewService(store)

	ride, err := service.Create(context.Background(), "user-id", CreateInput{
		Name: "  Breakfast Cycling Club  ", Visibility: VisibilityPrivate,
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if ride.Slug != "breakfast-cycling-club-2" {
		t.Fatalf("slug = %q, want collision-safe suffix", ride.Slug)
	}
	if len(store.createCalls) != 2 {
		t.Fatalf("create calls = %d, want 2", len(store.createCalls))
	}
}

func TestUpdateNormalizesRideDetails(t *testing.T) {
	store := &rideStoreStub{}
	service := NewService(store)

	ride, err := service.Update(context.Background(), "user", "ride", CreateInput{
		Name: "  Evening spin  ", City: " Hamilton ", Description: " Bring lights ", Visibility: VisibilityUnlisted,
	}, false)
	if err != nil {
		t.Fatalf("Update() error = %v", err)
	}
	if ride.Name != "Evening spin" || ride.City != "Hamilton" || ride.Description != "Bring lights" {
		t.Fatalf("updated ride = %#v, want normalized values", ride)
	}
	if store.updateInput.Visibility != VisibilityUnlisted {
		t.Fatalf("visibility = %q, want unlisted", store.updateInput.Visibility)
	}
}

func TestUpdateRejectsInvalidRideDetails(t *testing.T) {
	service := NewService(&rideStoreStub{})
	for _, input := range []CreateInput{
		{Name: "", Visibility: VisibilityPrivate},
		{Name: "Ride", Visibility: Visibility("secret")},
	} {
		if _, err := service.Update(context.Background(), "user", "ride", input, false); !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("Update(%#v) error = %v, want ErrInvalidInput", input, err)
		}
	}
}

func TestArchiveRequiresRideID(t *testing.T) {
	store := &rideStoreStub{}
	service := NewService(store)
	if err := service.Archive(context.Background(), "user", " ", false); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("Archive() error = %v, want ErrInvalidInput", err)
	}
	if err := service.Archive(context.Background(), "user", "ride-id", false); err != nil {
		t.Fatalf("Archive() error = %v", err)
	}
	if store.archivedID != "ride-id" {
		t.Fatalf("archived ID = %q, want ride-id", store.archivedID)
	}
}

func TestListPublicNormalizesDiscoveryFilters(t *testing.T) {
	store := &rideStoreStub{}
	service := NewService(store)
	latitude, longitude := 43.25, -79.87
	_, err := service.ListPublic(context.Background(), PublicFilter{
		Query:     `  100%_gravel  `,
		RideTypes: []string{"ROAD", "MTB", "road"}, Days: []int16{3, 3},
		DropPolicies: []string{"NO_DROP"}, Paces: []string{"Steady"}, Distances: []string{"short"},
		TimeWindows: []string{"early_morning"}, Latitude: &latitude, Longitude: &longitude,
	})
	if err != nil {
		t.Fatalf("ListPublic() error = %v", err)
	}
	filter := store.publicFilter
	if len(filter.RideTypes) != 2 || filter.RideTypes[0] != "road" || filter.RideTypes[1] != "mountain_bike" {
		t.Fatalf("ride types = %#v", filter.RideTypes)
	}
	if len(filter.Days) != 1 || filter.DropPolicies[0] != "no_drop" || filter.RadiusKM != 25 {
		t.Fatalf("normalized filter = %#v", filter)
	}
	if filter.Query != `100\%\_gravel` {
		t.Fatalf("escaped query = %q", filter.Query)
	}
}

func TestListPublicRejectsInvalidDiscoveryFilters(t *testing.T) {
	service := NewService(&rideStoreStub{})
	latitude := 43.25
	for _, filter := range []PublicFilter{
		{RideTypes: []string{"track"}},
		{Days: []int16{7}},
		{Paces: []string{"sendy"}},
		{Latitude: &latitude},
		{Offset: -1},
		{Latitude: rideFloatPointer(math.NaN()), Longitude: rideFloatPointer(-79)},
		{Latitude: rideFloatPointer(43), Longitude: rideFloatPointer(-79), RadiusKM: 1},
		{Latitude: rideFloatPointer(43), Longitude: rideFloatPointer(-79), RadiusKM: math.Inf(1)},
		{Latitude: rideFloatPointer(43), Longitude: rideFloatPointer(-79), RadiusKM: 4},
	} {
		if _, err := service.ListPublic(context.Background(), filter); !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("ListPublic(%#v) error = %v, want ErrInvalidInput", filter, err)
		}
	}
}

func rideFloatPointer(value float64) *float64 { return &value }

func TestArchiveDateRequiresScopedIdentifiers(t *testing.T) {
	store := &rideStoreStub{}
	service := NewService(store)
	if err := service.ArchiveDate(context.Background(), "user", "ride", "", false); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("ArchiveDate() error = %v, want ErrInvalidInput", err)
	}
	if err := service.ArchiveDate(context.Background(), "user", "ride", "date", false); err != nil {
		t.Fatalf("ArchiveDate() error = %v", err)
	}
	if store.archivedDateID != "date" {
		t.Fatalf("archived date ID = %q, want date", store.archivedDateID)
	}
}

func TestCreateDateRequiresHumanScheduleFields(t *testing.T) {
	store := &rideStoreStub{}
	service := NewService(store)
	valid := DateInput{
		Date: "2026-09-16", Name: " Morning ride ", StartTime: "06:15",
		Timezone: "America/Toronto", Status: "scheduled", Notes: " Bring lights ",
	}

	if _, err := service.CreateDate(context.Background(), "user", "ride", valid, false); err != nil {
		t.Fatalf("CreateDate() error = %v", err)
	}
	if store.dateInput.Name != "Morning ride" || store.dateInput.Notes != "Bring lights" {
		t.Fatalf("stored date = %#v, want normalized values", store.dateInput)
	}
	if len(store.dateInput.RideTypes) != 1 || store.dateInput.RideTypes[0] != "road" || store.dateInput.DropPolicy != "regroup" {
		t.Fatalf("stored date defaults = %#v, want road/regroup", store.dateInput)
	}

	for _, input := range []DateInput{
		{Date: "2026-09-16", Name: "Ride", StartTime: "", Timezone: "America/Toronto", Status: "scheduled"},
		{Date: "2026-09-16", Name: "Ride", StartTime: "06:15", Timezone: "Mars/Olympus", Status: "scheduled"},
		{Date: "2026-09-16", Name: "Ride", StartTime: "06:15", Timezone: "America/Toronto", Status: "draft"},
	} {
		if _, err := service.CreateDate(context.Background(), "user", "ride", input, false); !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("CreateDate(%#v) error = %v, want ErrInvalidInput", input, err)
		}
	}
}

func TestCreateDateValidatesRideDetails(t *testing.T) {
	store := &rideStoreStub{}
	service := NewService(store)
	latitude, longitude := 43.2527, -79.8711
	pace, distance := 28.5, 62.4
	elevation := 740
	valid := DateInput{
		Date: "2026-09-16", Name: "Mixed ride", StartTime: "06:15",
		Timezone: "America/Toronto", Status: "scheduled",
		RideTypes: []string{" Gravel ", "ROAD"}, DropPolicy: "no_drop",
		MeetupLatitude: &latitude, MeetupLongitude: &longitude,
		PaceKMH: &pace, DistanceKM: &distance, ElevationM: &elevation,
	}
	if _, err := service.CreateDate(context.Background(), "user", "ride", valid, false); err != nil {
		t.Fatalf("CreateDate() error = %v", err)
	}
	if got := store.dateInput.RideTypes; len(got) != 2 || got[0] != "gravel" || got[1] != "road" {
		t.Fatalf("normalized ride types = %#v, want gravel and road", got)
	}

	invalidLatitude := 91.0
	invalidPace := 101.0
	for _, input := range []DateInput{
		{Date: "2026-09-16", Name: "Ride", StartTime: "06:15", Timezone: "America/Toronto", Status: "scheduled", RideTypes: []string{"track"}},
		{Date: "2026-09-16", Name: "Ride", StartTime: "06:15", Timezone: "America/Toronto", Status: "scheduled", RideTypes: []string{"road", "road"}},
		{Date: "2026-09-16", Name: "Ride", StartTime: "06:15", Timezone: "America/Toronto", Status: "scheduled", DropPolicy: "maybe"},
		{Date: "2026-09-16", Name: "Ride", StartTime: "06:15", Timezone: "America/Toronto", Status: "scheduled", PaceKMH: &invalidPace},
		{Date: "2026-09-16", Name: "Ride", StartTime: "06:15", Timezone: "America/Toronto", Status: "scheduled", MeetupLatitude: &invalidLatitude},
	} {
		if _, err := service.CreateDate(context.Background(), "user", "ride", input, false); !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("CreateDate(%#v) error = %v, want ErrInvalidInput", input, err)
		}
	}
}
