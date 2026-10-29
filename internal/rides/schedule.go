package rides

import (
	"context"
	"strings"
	"time"
)

type Schedule struct {
	ID              string   `json:"id"`
	RideID          string   `json:"rideId"`
	RouteID         string   `json:"routeId,omitempty"`
	Name            string   `json:"name"`
	DayOfWeek       int      `json:"dayOfWeek"`
	WeeksOfMonth    []int16  `json:"weeksOfMonth"`
	StartsOn        string   `json:"startsOn,omitempty"`
	EndsOn          string   `json:"endsOn,omitempty"`
	StartTime       string   `json:"startTime"`
	Timezone        string   `json:"timezone"`
	Active          bool     `json:"active"`
	MeetupName      string   `json:"meetupName"`
	MeetupAddress   string   `json:"meetupAddress"`
	MeetupLatitude  *float64 `json:"meetupLatitude,omitempty"`
	MeetupLongitude *float64 `json:"meetupLongitude,omitempty"`
	RideTypes       []string `json:"rideTypes"`
	DropPolicy      string   `json:"dropPolicy"`
	DistanceKM      *float64 `json:"distanceKm,omitempty"`
	ElevationM      *int     `json:"elevationM,omitempty"`
	Notes           string   `json:"notes"`
}

type ScheduleInput struct {
	RouteID         string   `json:"routeId"`
	Name            string   `json:"name"`
	DayOfWeek       int      `json:"dayOfWeek"`
	WeeksOfMonth    []int16  `json:"weeksOfMonth"`
	StartsOn        string   `json:"startsOn"`
	EndsOn          string   `json:"endsOn"`
	StartTime       string   `json:"startTime"`
	Timezone        string   `json:"timezone"`
	Active          bool     `json:"active"`
	MeetupName      string   `json:"meetupName"`
	MeetupAddress   string   `json:"meetupAddress"`
	MeetupLatitude  *float64 `json:"meetupLatitude"`
	MeetupLongitude *float64 `json:"meetupLongitude"`
	RideTypes       []string `json:"rideTypes"`
	DropPolicy      string   `json:"dropPolicy"`
	DistanceKM      *float64 `json:"distanceKm"`
	ElevationM      *int     `json:"elevationM"`
	Notes           string   `json:"notes"`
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
	normalized, err := NormalizeScheduleInput(input)
	if err != nil {
		return Schedule{}, err
	}
	return service.store.CreateSchedule(ctx, userID, rideID, normalized, platformAdmin)
}

func (service *ScheduleService) Update(ctx context.Context, userID, rideID, scheduleID string, input ScheduleInput, platformAdmin bool) (Schedule, error) {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(scheduleID) == "" {
		return Schedule{}, ErrInvalidInput
	}
	normalized, err := NormalizeScheduleInput(input)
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

// NormalizeScheduleInput applies the same rules to schedule proposals and writes.
func NormalizeScheduleInput(input ScheduleInput) (ScheduleInput, error) {
	input.RouteID = strings.TrimSpace(input.RouteID)
	input.StartsOn = strings.TrimSpace(input.StartsOn)
	input.EndsOn = strings.TrimSpace(input.EndsOn)
	details, err := normalizeDateInput(DateInput{
		Date: "2000-01-01", Name: input.Name, StartTime: input.StartTime, Timezone: input.Timezone,
		Status: "scheduled", MeetupName: input.MeetupName, MeetupAddress: input.MeetupAddress,
		MeetupLatitude: input.MeetupLatitude, MeetupLongitude: input.MeetupLongitude,
		RideTypes: input.RideTypes, DropPolicy: input.DropPolicy, DistanceKM: input.DistanceKM, ElevationM: input.ElevationM, Notes: input.Notes,
	})
	if err != nil || input.DayOfWeek < 0 || input.DayOfWeek > 6 {
		return ScheduleInput{}, ErrInvalidInput
	}
	input.Name, input.StartTime, input.Timezone = details.Name, details.StartTime, details.Timezone
	input.MeetupName, input.MeetupAddress = details.MeetupName, details.MeetupAddress
	input.RideTypes, input.DropPolicy, input.Notes = details.RideTypes, details.DropPolicy, details.Notes

	if input.WeeksOfMonth == nil {
		input.WeeksOfMonth = []int16{}
	}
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
