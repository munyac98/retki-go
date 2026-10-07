package rides

import (
	"context"
	"strings"
	"time"
)

type Schedule struct {
	ID              string
	RideID          string
	RouteID         string
	Name            string
	DayOfWeek       int
	WeeksOfMonth    []int16
	StartsOn        string
	EndsOn          string
	StartTime       string
	Timezone        string
	Active          bool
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

type ScheduleInput struct {
	RouteID         string
	Name            string
	DayOfWeek       int
	WeeksOfMonth    []int16
	StartsOn        string
	EndsOn          string
	StartTime       string
	Timezone        string
	Active          bool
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

type ScheduleStore interface {
	ListSchedules(context.Context, string, string, bool) ([]Schedule, error)
	CreateSchedule(context.Context, string, string, ScheduleInput, bool) (Schedule, error)
	UpdateSchedule(context.Context, string, string, string, ScheduleInput, bool) (Schedule, error)
	ArchiveSchedule(context.Context, string, string, string, bool) error
}

type ScheduleService struct {
	store ScheduleStore
}

func NewScheduleService(store ScheduleStore) *ScheduleService {
	return &ScheduleService{store: store}
}

func (service *ScheduleService) List(ctx context.Context, userID, rideID string, platformAdmin bool) ([]Schedule, error) {
	if strings.TrimSpace(rideID) == "" {
		return nil, ErrInvalidInput
	}
	return service.store.ListSchedules(ctx, userID, rideID, platformAdmin)
}

func (service *ScheduleService) Create(ctx context.Context, userID, rideID string, input ScheduleInput, platformAdmin bool) (Schedule, error) {
	if strings.TrimSpace(rideID) == "" {
		return Schedule{}, ErrInvalidInput
	}
	normalized, err := normalizeScheduleInput(input)
	if err != nil {
		return Schedule{}, err
	}
	return service.store.CreateSchedule(ctx, userID, rideID, normalized, platformAdmin)
}

func (service *ScheduleService) Update(ctx context.Context, userID, rideID, scheduleID string, input ScheduleInput, platformAdmin bool) (Schedule, error) {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(scheduleID) == "" {
		return Schedule{}, ErrInvalidInput
	}
	normalized, err := normalizeScheduleInput(input)
	if err != nil {
		return Schedule{}, err
	}
	return service.store.UpdateSchedule(ctx, userID, rideID, scheduleID, normalized, platformAdmin)
}

func (service *ScheduleService) Archive(ctx context.Context, userID, rideID, scheduleID string, platformAdmin bool) error {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(scheduleID) == "" {
		return ErrInvalidInput
	}
	return service.store.ArchiveSchedule(ctx, userID, rideID, scheduleID, platformAdmin)
}

func normalizeScheduleInput(input ScheduleInput) (ScheduleInput, error) {
	input.RouteID = strings.TrimSpace(input.RouteID)
	input.StartsOn = strings.TrimSpace(input.StartsOn)
	input.EndsOn = strings.TrimSpace(input.EndsOn)
	details, err := normalizeDateInput(DateInput{
		Date: "2000-01-01", Name: input.Name, StartTime: input.StartTime, Timezone: input.Timezone,
		Status: "scheduled", MeetupName: input.MeetupName, MeetupAddress: input.MeetupAddress,
		MeetupLatitude: input.MeetupLatitude, MeetupLongitude: input.MeetupLongitude,
		RideTypes: input.RideTypes, DropPolicy: input.DropPolicy, PaceKMH: input.PaceKMH,
		DistanceKM: input.DistanceKM, ElevationM: input.ElevationM, Notes: input.Notes,
	})
	if err != nil || input.DayOfWeek < 0 || input.DayOfWeek > 6 {
		return ScheduleInput{}, ErrInvalidInput
	}
	input.Name, input.StartTime, input.Timezone = details.Name, details.StartTime, details.Timezone
	input.MeetupName, input.MeetupAddress = details.MeetupName, details.MeetupAddress
	input.RideTypes, input.DropPolicy, input.Notes = details.RideTypes, details.DropPolicy, details.Notes

	seenWeeks := make(map[int16]bool, len(input.WeeksOfMonth))
	for _, week := range input.WeeksOfMonth {
		if week < 1 || week > 5 || seenWeeks[week] {
			return ScheduleInput{}, ErrInvalidInput
		}
		seenWeeks[week] = true
	}
	var startsOn, endsOn time.Time
	if input.StartsOn != "" {
		startsOn, err = time.Parse("2006-01-02", input.StartsOn)
		if err != nil {
			return ScheduleInput{}, ErrInvalidInput
		}
	}
	if input.EndsOn != "" {
		endsOn, err = time.Parse("2006-01-02", input.EndsOn)
		if err != nil {
			return ScheduleInput{}, ErrInvalidInput
		}
	}
	if !startsOn.IsZero() && !endsOn.IsZero() && endsOn.Before(startsOn) {
		return ScheduleInput{}, ErrInvalidInput
	}
	return input, nil
}
