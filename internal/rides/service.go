package rides

import (
	"context"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/gosimple/slug"
)

var (
	ErrForbidden         = errors.New("ride access denied")
	ErrInvalidInput      = errors.New("invalid ride details")
	ErrIncompleteListing = errors.New("ride needs a complete upcoming date")
	ErrSlugCollision     = errors.New("ride slug already exists")
)

type Visibility string

const (
	VisibilityPublic   Visibility = "public"
	VisibilityUnlisted Visibility = "unlisted"
	VisibilityPrivate  Visibility = "private"
)

type Ride struct {
	ID          string
	Name        string
	Slug        string
	City        string
	Description string
	Visibility  Visibility
	Published   bool
	Owner       bool
}

type Manager struct {
	UserID string
	Email  string
}

type PendingInvite struct {
	ID    string
	Email string
}

type Access struct {
	OwnerEmail     string
	Managers       []Manager
	PendingInvites []PendingInvite
}

type RideDate struct {
	publicStartTime string // Exact database clock for keyset ordering; display stays HH:MM.
	ID              string
	RideID          string
	RideSlug        string
	GroupName       string
	RouteID         string
	Date            time.Time
	Name            string
	StartTime       string
	Timezone        string
	Status          string
	MeetupName      string
	MeetupAddress   string
	MeetupLatitude  *float64
	MeetupLongitude *float64
	RideTypes       []string
	DropPolicy      string
	PaceKMH         *float64
	DistanceKM      *float64
	ElevationM      *int
	Notes           string
}

type DateInput struct {
	Date            string
	Name            string
	StartTime       string
	Timezone        string
	Status          string
	MeetupName      string
	MeetupAddress   string
	MeetupLatitude  *float64
	MeetupLongitude *float64
	RideTypes       []string
	DropPolicy      string
	PaceKMH         *float64
	DistanceKM      *float64
	ElevationM      *int
	Notes           string
}

// PublicDateQuery pages the public date picker independently of the selected ride date.
type PublicDateQuery struct{ Date, DateID, After, Before string }

type PublicRide struct {
	SelectedDate  *RideDate
	NextDates     string
	PreviousDates string
	ID            string
	Name          string
	Slug          string
	City          string
	Description   string
	Tags          []string
	ImageURL      string
	Units         string
	Visibility    Visibility
	Dates         []RideDate
	Links         []RideLink
}

type PublicFilter struct {
	Query        string
	Near         string
	RideTypes    []string
	Days         []int16
	Paces        []string
	Distances    []string
	DropPolicies []string
	TimeWindows  []string
	Latitude     *float64
	Longitude    *float64
	RadiusKM     float64
	Limit        int
	Offset       int
}

type CreateInput struct {
	Name        string
	City        string
	Description string
	Visibility  Visibility
}

type Store interface {
	ListForUser(context.Context, string, bool) ([]Ride, error)
	Create(context.Context, string, string, CreateInput) (Ride, error)
	GetForUser(context.Context, string, string, bool) (Ride, error)
	Update(context.Context, string, string, CreateInput, bool) (Ride, error)
	Archive(context.Context, string, string, bool) error
	AccessForUser(context.Context, string, string, bool) (Access, error)
	InviteManager(context.Context, string, string, string, bool) error
	RemoveManager(context.Context, string, string, string, bool) error
	CancelInvite(context.Context, string, string, string, bool) error
	AcceptInvites(context.Context, string, string) error
	ListDates(context.Context, string, string, bool) ([]RideDate, error)
	CreateDate(context.Context, string, string, DateInput, bool) (RideDate, error)
	GetDate(context.Context, string, string, string, bool) (RideDate, error)
	UpdateDate(context.Context, string, string, string, DateInput, bool) (RideDate, error)
	ArchiveDate(context.Context, string, string, string, bool) error
	ListPublic(context.Context, PublicFilter) ([]PublicRide, error)
	GetPublicBySlug(context.Context, string, string, bool, ...PublicDateQuery) (PublicRide, error)
	ListPublicDates(context.Context, time.Time, time.Time, int) ([]RideDate, error)
	HasCompleteUpcomingDate(context.Context, string) (bool, error)
}

type Service struct {
	store         Store
	scheduleStore ScheduleStore
	linkStore     RideLinkStore
}

func NewService(store Store) *Service {
	scheduleStore, _ := store.(ScheduleStore)
	linkStore, _ := store.(RideLinkStore)
	return &Service{store: store, scheduleStore: scheduleStore, linkStore: linkStore}
}

func (service *Service) ListLinks(ctx context.Context, userID, rideID string, platformAdmin bool) ([]RideLink, error) {
	if service.linkStore == nil || strings.TrimSpace(rideID) == "" {
		return nil, ErrInvalidInput
	}
	return service.linkStore.ListLinks(ctx, userID, rideID, platformAdmin)
}

func (service *Service) CreateLink(ctx context.Context, userID, rideID string, input RideLinkInput, platformAdmin bool) (RideLink, error) {
	if service.linkStore == nil || strings.TrimSpace(rideID) == "" {
		return RideLink{}, ErrInvalidInput
	}
	input, err := normalizeRideLinkInput(input)
	if err != nil {
		return RideLink{}, err
	}
	return service.linkStore.CreateLink(ctx, userID, rideID, input, platformAdmin)
}

func (service *Service) UpdateLink(ctx context.Context, userID, rideID, linkID string, input RideLinkInput, platformAdmin bool) (RideLink, error) {
	if service.linkStore == nil || strings.TrimSpace(rideID) == "" || strings.TrimSpace(linkID) == "" {
		return RideLink{}, ErrInvalidInput
	}
	input, err := normalizeRideLinkInput(input)
	if err != nil {
		return RideLink{}, err
	}
	return service.linkStore.UpdateLink(ctx, userID, rideID, linkID, input, platformAdmin)
}

func (service *Service) DeleteLink(ctx context.Context, userID, rideID, linkID string, platformAdmin bool) error {
	if service.linkStore == nil || strings.TrimSpace(rideID) == "" || strings.TrimSpace(linkID) == "" {
		return ErrInvalidInput
	}
	return service.linkStore.DeleteLink(ctx, userID, rideID, linkID, platformAdmin)
}

func (service *Service) ListSchedules(ctx context.Context, userID, rideID string, platformAdmin bool) ([]Schedule, error) {
	if service.scheduleStore == nil {
		return nil, ErrForbidden
	}
	return NewScheduleService(service.scheduleStore).List(ctx, userID, rideID, platformAdmin)
}

func (service *Service) CreateSchedule(ctx context.Context, userID, rideID string, input ScheduleInput, platformAdmin bool) (Schedule, error) {
	if service.scheduleStore == nil {
		return Schedule{}, ErrForbidden
	}
	return NewScheduleService(service.scheduleStore).Create(ctx, userID, rideID, input, platformAdmin)
}

func (service *Service) UpdateSchedule(ctx context.Context, userID, rideID, scheduleID string, input ScheduleInput, platformAdmin bool) (Schedule, error) {
	if service.scheduleStore == nil {
		return Schedule{}, ErrForbidden
	}
	return NewScheduleService(service.scheduleStore).Update(ctx, userID, rideID, scheduleID, input, platformAdmin)
}

func (service *Service) ArchiveSchedule(ctx context.Context, userID, rideID, scheduleID string, platformAdmin bool) error {
	if service.scheduleStore == nil {
		return ErrForbidden
	}
	return NewScheduleService(service.scheduleStore).Archive(ctx, userID, rideID, scheduleID, platformAdmin)
}

func (service *Service) ListForUser(ctx context.Context, userID string, platformAdmin bool) ([]Ride, error) {
	return service.store.ListForUser(ctx, userID, platformAdmin)
}

func (service *Service) Create(ctx context.Context, userID string, input CreateInput) (Ride, error) {
	input, err := normalizeRideInput(input)
	if err != nil {
		return Ride{}, err
	}
	if input.Visibility != VisibilityPrivate {
		return Ride{}, ErrIncompleteListing
	}

	baseSlug := slug.Make(input.Name)
	if baseSlug == "" {
		return Ride{}, ErrInvalidInput
	}
	for suffix := 0; suffix < 100; suffix++ {
		candidate := baseSlug
		if suffix > 0 {
			candidate = fmt.Sprintf("%s-%d", baseSlug, suffix+1)
		}
		ride, err := service.store.Create(ctx, userID, candidate, input)
		if errors.Is(err, ErrSlugCollision) {
			continue
		}
		return ride, err
	}
	return Ride{}, ErrSlugCollision
}

func (service *Service) Update(ctx context.Context, userID, rideID string, input CreateInput, platformAdmin bool) (Ride, error) {
	if strings.TrimSpace(rideID) == "" {
		return Ride{}, ErrInvalidInput
	}
	normalized, err := normalizeRideInput(input)
	if err != nil {
		return Ride{}, err
	}
	if _, err := service.store.GetForUser(ctx, userID, rideID, platformAdmin); err != nil {
		return Ride{}, err
	}
	if normalized.Visibility != VisibilityPrivate {
		complete, err := service.store.HasCompleteUpcomingDate(ctx, rideID)
		if err != nil {
			return Ride{}, err
		}
		if !complete {
			return Ride{}, ErrIncompleteListing
		}
	}
	return service.store.Update(ctx, userID, rideID, normalized, platformAdmin)
}

func (service *Service) Archive(ctx context.Context, userID, rideID string, platformAdmin bool) error {
	if strings.TrimSpace(rideID) == "" {
		return ErrInvalidInput
	}
	return service.store.Archive(ctx, userID, rideID, platformAdmin)
}

func (service *Service) GetForUser(ctx context.Context, userID, rideID string, platformAdmin bool) (Ride, error) {
	return service.store.GetForUser(ctx, userID, rideID, platformAdmin)
}

func (service *Service) AccessForUser(ctx context.Context, userID, rideID string, platformAdmin bool) (Access, error) {
	return service.store.AccessForUser(ctx, userID, rideID, platformAdmin)
}

func (service *Service) InviteManager(ctx context.Context, requesterID, rideID, rawEmail string, platformAdmin bool) error {
	email := strings.ToLower(strings.TrimSpace(rawEmail))
	if email == "" || len(email) > 254 || !strings.Contains(email, "@") {
		return ErrInvalidInput
	}
	return service.store.InviteManager(ctx, requesterID, rideID, email, platformAdmin)
}

func (service *Service) RemoveManager(ctx context.Context, requesterID, rideID, managerID string, platformAdmin bool) error {
	if managerID == "" {
		return ErrInvalidInput
	}
	return service.store.RemoveManager(ctx, requesterID, rideID, managerID, platformAdmin)
}

func (service *Service) CancelInvite(ctx context.Context, requesterID, rideID, inviteID string, platformAdmin bool) error {
	if inviteID == "" {
		return ErrInvalidInput
	}
	return service.store.CancelInvite(ctx, requesterID, rideID, inviteID, platformAdmin)
}

func (service *Service) AcceptInvites(ctx context.Context, userID, email string) error {
	return service.store.AcceptInvites(ctx, userID, strings.ToLower(strings.TrimSpace(email)))
}

func (service *Service) ListDates(ctx context.Context, userID, rideID string, platformAdmin bool) ([]RideDate, error) {
	return service.store.ListDates(ctx, userID, rideID, platformAdmin)
}

func (service *Service) CreateDate(ctx context.Context, userID, rideID string, input DateInput, platformAdmin bool) (RideDate, error) {
	normalized, err := normalizeDateInput(input)
	if err != nil {
		return RideDate{}, err
	}
	return service.store.CreateDate(ctx, userID, rideID, normalized, platformAdmin)
}

func (service *Service) GetDate(ctx context.Context, userID, rideID, dateID string, platformAdmin bool) (RideDate, error) {
	return service.store.GetDate(ctx, userID, rideID, dateID, platformAdmin)
}

func (service *Service) UpdateDate(ctx context.Context, userID, rideID, dateID string, input DateInput, platformAdmin bool) (RideDate, error) {
	normalized, err := normalizeDateInput(input)
	if err != nil {
		return RideDate{}, err
	}
	return service.store.UpdateDate(ctx, userID, rideID, dateID, normalized, platformAdmin)
}

func (service *Service) ArchiveDate(ctx context.Context, userID, rideID, dateID string, platformAdmin bool) error {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(dateID) == "" {
		return ErrInvalidInput
	}
	return service.store.ArchiveDate(ctx, userID, rideID, dateID, platformAdmin)
}

func (service *Service) ListPublic(ctx context.Context, filter PublicFilter) ([]PublicRide, error) {
	filter, err := normalizePublicFilter(filter)
	if err != nil {
		return nil, err
	}
	return service.store.ListPublic(ctx, filter)
}

func normalizePublicFilter(filter PublicFilter) (PublicFilter, error) {
	filter.Query = strings.TrimSpace(filter.Query)
	filter.Near = strings.TrimSpace(filter.Near)
	if len(filter.Query) > 100 || len(filter.Near) > 100 || filter.Offset < 0 || filter.Offset > 10_000 {
		return PublicFilter{}, ErrInvalidInput
	}
	if filter.Limit < 1 || filter.Limit > 100 {
		filter.Limit = 30
	}
	filter.Query = escapeLikePattern(filter.Query)
	filter.Near = escapeLikePattern(filter.Near)
	if (filter.Latitude == nil) != (filter.Longitude == nil) {
		return PublicFilter{}, ErrInvalidInput
	}
	if filter.Latitude != nil {
		if math.IsNaN(*filter.Latitude) || math.IsInf(*filter.Latitude, 0) ||
			math.IsNaN(*filter.Longitude) || math.IsInf(*filter.Longitude, 0) ||
			*filter.Latitude < -90 || *filter.Latitude > 90 || *filter.Longitude < -180 || *filter.Longitude > 180 {
			return PublicFilter{}, ErrInvalidInput
		}
		if math.IsNaN(filter.RadiusKM) || math.IsInf(filter.RadiusKM, 0) ||
			(filter.RadiusKM != 0 && filter.RadiusKM < 5) || filter.RadiusKM > 100 {
			return PublicFilter{}, ErrInvalidInput
		}
		if filter.RadiusKM == 0 {
			filter.RadiusKM = 25
		} else if filter.RadiusKM < 5 {
			return PublicFilter{}, ErrInvalidInput
		}
	}
	var err error
	if filter.RideTypes, err = normalizeFilterValues(filter.RideTypes,
		map[string]string{"road": "road", "gravel": "gravel", "mtb": "mountain_bike", "mountain_bike": "mountain_bike"}); err != nil {
		return PublicFilter{}, err
	}
	if filter.Paces, err = normalizeFilterValues(filter.Paces,
		map[string]string{"social": "social", "steady": "steady", "fast": "fast"}); err != nil {
		return PublicFilter{}, err
	}
	if filter.Distances, err = normalizeFilterValues(filter.Distances,
		map[string]string{"short": "short", "medium": "medium", "long": "long"}); err != nil {
		return PublicFilter{}, err
	}
	if filter.DropPolicies, err = normalizeFilterValues(filter.DropPolicies,
		map[string]string{"no_drop": "no_drop", "regroup": "regroup", "drop": "drop"}); err != nil {
		return PublicFilter{}, err
	}
	if filter.TimeWindows, err = normalizeFilterValues(filter.TimeWindows,
		map[string]string{"early_morning": "early_morning", "morning": "morning", "afternoon": "afternoon", "evening": "evening"}); err != nil {
		return PublicFilter{}, err
	}
	seenDays := make(map[int16]bool, len(filter.Days))
	uniqueDays := make([]int16, 0, len(filter.Days))
	for _, day := range filter.Days {
		if day < 0 || day > 6 {
			return PublicFilter{}, ErrInvalidInput
		}
		if !seenDays[day] {
			seenDays[day] = true
			uniqueDays = append(uniqueDays, day)
		}
	}
	filter.Days = uniqueDays
	return filter, nil
}

func escapeLikePattern(value string) string {
	value = strings.ReplaceAll(value, `\`, `\\`)
	value = strings.ReplaceAll(value, `%`, `\%`)
	return strings.ReplaceAll(value, `_`, `\_`)
}

func normalizeFilterValues(values []string, allowed map[string]string) ([]string, error) {
	seen := make(map[string]bool, len(values))
	normalized := make([]string, 0, len(values))
	for _, value := range values {
		value = strings.ToLower(strings.TrimSpace(value))
		canonical, valid := allowed[value]
		if !valid {
			return nil, ErrInvalidInput
		}
		if !seen[canonical] {
			seen[canonical] = true
			normalized = append(normalized, canonical)
		}
	}
	return normalized, nil
}

func (service *Service) GetPublicBySlug(ctx context.Context, slug, viewerID string, platformAdmin bool, options ...PublicDateQuery) (PublicRide, error) {
	slug = strings.TrimSpace(slug)
	if slug == "" || len(slug) > 120 {
		return PublicRide{}, ErrInvalidInput
	}
	if len(options) > 1 {
		return PublicRide{}, ErrInvalidInput
	}
	if len(options) == 1 {
		if err := validatePublicDateQuery(options[0]); err != nil {
			return PublicRide{}, err
		}
	}
	return service.store.GetPublicBySlug(ctx, slug, viewerID, platformAdmin, options...)
}

func (service *Service) ListPublicDates(ctx context.Context, start, end time.Time, limit int) ([]RideDate, error) {
	if !end.After(start) || limit < 1 || limit > 500 {
		return nil, ErrInvalidInput
	}
	return service.store.ListPublicDates(ctx, start, end, limit)
}

func normalizeDateInput(input DateInput) (DateInput, error) {
	input.Name = strings.TrimSpace(input.Name)
	input.Timezone = strings.TrimSpace(input.Timezone)
	input.MeetupName = strings.TrimSpace(input.MeetupName)
	input.MeetupAddress = strings.TrimSpace(input.MeetupAddress)
	input.Notes = strings.TrimSpace(input.Notes)
	input.DropPolicy = strings.TrimSpace(input.DropPolicy)
	if len(input.RideTypes) == 0 {
		input.RideTypes = []string{"road"}
	}
	if input.DropPolicy == "" {
		input.DropPolicy = "regroup"
	}
	if input.Name == "" || len(input.Name) > 100 || len(input.Timezone) > 100 || input.Timezone == "" ||
		len(input.MeetupName) > 150 || len(input.MeetupAddress) > 300 || len(input.Notes) > 2000 {
		return DateInput{}, ErrInvalidInput
	}
	if _, err := time.Parse("2006-01-02", input.Date); err != nil {
		return DateInput{}, ErrInvalidInput
	}
	if _, err := time.Parse("15:04", input.StartTime); err != nil {
		return DateInput{}, ErrInvalidInput
	}
	if _, err := time.LoadLocation(input.Timezone); err != nil {
		return DateInput{}, ErrInvalidInput
	}
	if input.Status != "scheduled" && input.Status != "cancelled" {
		return DateInput{}, ErrInvalidInput
	}
	allowedRideTypes := map[string]bool{"road": true, "gravel": true, "mountain_bike": true}
	seenRideTypes := make(map[string]bool, len(input.RideTypes))
	for index, rideType := range input.RideTypes {
		rideType = strings.TrimSpace(strings.ToLower(rideType))
		if !allowedRideTypes[rideType] || seenRideTypes[rideType] {
			return DateInput{}, ErrInvalidInput
		}
		seenRideTypes[rideType] = true
		input.RideTypes[index] = rideType
	}
	if input.DropPolicy != "no_drop" && input.DropPolicy != "regroup" && input.DropPolicy != "drop" {
		return DateInput{}, ErrInvalidInput
	}
	if input.PaceKMH != nil && (*input.PaceKMH <= 0 || *input.PaceKMH > 100) {
		return DateInput{}, ErrInvalidInput
	}
	if input.DistanceKM != nil && (*input.DistanceKM <= 0 || *input.DistanceKM > 1000) {
		return DateInput{}, ErrInvalidInput
	}
	if input.ElevationM != nil && (*input.ElevationM < 0 || *input.ElevationM > 30000) {
		return DateInput{}, ErrInvalidInput
	}
	if (input.MeetupLatitude == nil) != (input.MeetupLongitude == nil) {
		return DateInput{}, ErrInvalidInput
	}
	if input.MeetupLatitude != nil && (*input.MeetupLatitude < -90 || *input.MeetupLatitude > 90 ||
		*input.MeetupLongitude < -180 || *input.MeetupLongitude > 180) {
		return DateInput{}, ErrInvalidInput
	}
	return input, nil
}

func normalizeRideInput(input CreateInput) (CreateInput, error) {
	input.Name = strings.TrimSpace(input.Name)
	input.City = strings.TrimSpace(input.City)
	input.Description = strings.TrimSpace(input.Description)
	if input.Name == "" || len(input.Name) > 100 || len(input.City) > 100 || len(input.Description) > 2000 {
		return CreateInput{}, ErrInvalidInput
	}
	if input.Visibility != VisibilityPublic && input.Visibility != VisibilityUnlisted && input.Visibility != VisibilityPrivate {
		return CreateInput{}, ErrInvalidInput
	}
	return input, nil
}
