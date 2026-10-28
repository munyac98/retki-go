package rides

import (
	"context"
	"errors"
	"testing"
)

type scheduleStoreStub struct {
	input ScheduleInput
}

func (*scheduleStoreStub) ListSchedules(context.Context, string, string, bool) ([]Schedule, error) {
	return nil, nil
}

func (store *scheduleStoreStub) CreateSchedule(_ context.Context, _, _ string, input ScheduleInput, _ bool) (Schedule, error) {
	store.input = input
	return Schedule{Name: input.Name}, nil
}

func (*scheduleStoreStub) UpdateSchedule(context.Context, string, string, string, ScheduleInput, bool) (Schedule, error) {
	return Schedule{}, nil
}

func (*scheduleStoreStub) ArchiveSchedule(context.Context, string, string, string, bool) error {
	return nil
}

func TestCreateScheduleNormalizesDefaults(t *testing.T) {
	store := &scheduleStoreStub{}
	service := NewScheduleService(store)
	_, err := service.Create(context.Background(), "user", "ride", ScheduleInput{
		Name: " Wednesday ride ", DayOfWeek: 3, StartTime: "18:00",
		Timezone: "America/Toronto", Active: true,
	}, false)
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if store.input.Name != "Wednesday ride" || store.input.WeeksOfMonth == nil || len(store.input.RideTypes) != 1 ||
		store.input.RideTypes[0] != "road" || store.input.DropPolicy != "regroup" {
		t.Fatalf("normalized input = %#v", store.input)
	}
}

func TestCreateScheduleRejectsInvalidRecurrence(t *testing.T) {
	service := NewScheduleService(&scheduleStoreStub{})
	base := ScheduleInput{
		Name: "Wednesday ride", DayOfWeek: 3, StartTime: "18:00",
		Timezone: "America/Toronto", Active: true,
	}
	cases := []ScheduleInput{
		func() ScheduleInput { input := base; input.DayOfWeek = 7; return input }(),
		func() ScheduleInput { input := base; input.WeeksOfMonth = []int16{1, 1}; return input }(),
		func() ScheduleInput { input := base; input.WeeksOfMonth = []int16{6}; return input }(),
		func() ScheduleInput {
			input := base
			input.StartsOn = "2026-09-02"
			input.EndsOn = "2026-09-01"
			return input
		}(),
		func() ScheduleInput { input := base; input.StartsOn = "September"; return input }(),
	}
	for _, input := range cases {
		if _, err := service.Create(context.Background(), "user", "ride", input, false); !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("Create(%#v) error = %v, want ErrInvalidInput", input, err)
		}
	}
}

func TestScheduleOperationsRequireScopedIDs(t *testing.T) {
	service := NewScheduleService(&scheduleStoreStub{})
	if _, err := service.List(context.Background(), "user", "", false); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("List() error = %v, want ErrInvalidInput", err)
	}
	if err := service.Archive(context.Background(), "user", "ride", "", false); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("Archive() error = %v, want ErrInvalidInput", err)
	}
}
