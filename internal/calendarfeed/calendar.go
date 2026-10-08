package calendarfeed

import (
	"errors"
	"fmt"
	"strings"
	"time"

	ics "github.com/arran4/golang-ical"
	"github.com/munyac98/retki-go/internal/rides"
)

var ErrInvalidDate = errors.New("ride date cannot be exported")

func Build(ride rides.PublicRide, dates []rides.RideDate, rideURL string, now time.Time) ([]byte, error) {
	calendar := ics.NewCalendarFor("retki.ca")
	calendar.SetMethod(ics.MethodPublish)
	calendar.SetName(ride.Name)
	calendar.SetDescription(ride.Description)
	calendar.SetUrl(rideURL)

	for _, date := range dates {
		if err := addEvent(calendar, ride, date, rideURL, now); err != nil {
			return nil, err
		}
	}
	return []byte(calendar.Serialize()), nil
}

func addEvent(calendar *ics.Calendar, ride rides.PublicRide, date rides.RideDate, rideURL string, now time.Time) error {
	location, err := time.LoadLocation(date.Timezone)
	if err != nil {
		return fmt.Errorf("%w: timezone: %v", ErrInvalidDate, err)
	}
	start, err := time.ParseInLocation("2006-01-02 15:04", date.Date.Format("2006-01-02")+" "+date.StartTime, location)
	if err != nil {
		return fmt.Errorf("%w: start: %v", ErrInvalidDate, err)
	}

	event := calendar.AddEvent(date.ID + "@retki.ca")
	event.SetDtStampTime(now.UTC())
	event.SetStartAt(start.UTC())
	event.SetEndAt(start.Add(estimatedDuration(date)).UTC())
	event.SetSummary(date.Name + " · " + ride.Name)
	event.SetLocation(joinNonEmpty(date.MeetupName, date.MeetupAddress))
	description := strings.TrimSpace(date.Notes)
	if description != "" {
		description += "\n\n"
	}
	description += rideURL
	event.SetDescription(description)
	event.SetURL(rideURL)
	if date.MeetupLatitude != nil && date.MeetupLongitude != nil {
		event.SetGeo(*date.MeetupLatitude, *date.MeetupLongitude)
	}
	if date.Status == "cancelled" {
		event.SetStatus(ics.ObjectStatusCancelled)
	}
	return nil
}

func estimatedDuration(date rides.RideDate) time.Duration {
	if date.DistanceKM != nil && date.PaceKMH != nil && *date.DistanceKM > 0 && *date.PaceKMH > 0 {
		duration := time.Duration((*date.DistanceKM / *date.PaceKMH) * float64(time.Hour))
		if duration >= 15*time.Minute && duration <= 24*time.Hour {
			return duration
		}
	}
	return 2 * time.Hour
}

func joinNonEmpty(values ...string) string {
	result := make([]string, 0, len(values))
	for _, value := range values {
		if value = strings.TrimSpace(value); value != "" {
			result = append(result, value)
		}
	}
	return strings.Join(result, ", ")
}
