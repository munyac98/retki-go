package legacyimport

import (
	"encoding/json"
	"time"
)

const defaultTimezone = "America/Toronto"

type legacyUser struct {
	ID        int
	Email     string
	Role      string
	CreatedAt time.Time
	UpdatedAt time.Time
}

type legacyRide struct {
	ID          int
	OwnerID     *int
	Name        string
	Slug        string
	City        *string
	Description *string
	Tags        []string
	ImageURL    *string
	Units       string
	Active      bool
	Visibility  string
	VerifiedAt  *time.Time
	CreatedAt   time.Time
	UpdatedAt   time.Time
	DeletedAt   *time.Time
}

type legacyManager struct {
	RideID    int
	UserID    int
	CreatedAt time.Time
}

type legacyRoute struct {
	ID               int
	RideID           *int
	Name             string
	RideTypes        []string
	SourceType       string
	Polyline         *string
	Waypoints        *string
	ElevationProfile *string
	Annotations      json.RawMessage
	DistanceKM       *int
	ElevationGainM   *int
	ElevationLossM   *int
	ElevationM       *int
	ExternalURL      *string
	CreatedAt        time.Time
	UpdatedAt        time.Time
	DeletedAt        *time.Time
}

type legacySchedule struct {
	ID               int
	RideID           int
	Name             string
	RideTypes        []string
	DropPolicy       string
	PaceKMH          *int
	DistanceKM       *int
	ElevationM       *int
	StartTime        *string
	MeetupName       *string
	MeetupLatitude   *float64
	MeetupLongitude  *float64
	DayOfWeek        int
	WeeksOfMonth     []int32
	StartsOn         *time.Time
	EndsOn           *time.Time
	SourceType       string
	Polyline         *string
	Waypoints        *string
	ElevationProfile *string
	Annotations      json.RawMessage
	Alternatives     json.RawMessage
	ElevationGainM   *int
	ElevationLossM   *int
	ExternalURL      *string
	Active           bool
	CreatedAt        time.Time
	UpdatedAt        time.Time
	DeletedAt        *time.Time
}

type legacyOccurrence struct {
	ID               int
	ScheduleID       int
	Date             time.Time
	Status           string
	Inherits         bool
	Name             *string
	StartTime        *string
	MeetupName       *string
	MeetupLatitude   *float64
	MeetupLongitude  *float64
	PaceKMH          *int
	DistanceKM       *int
	ElevationM       *int
	SourceType       *string
	Polyline         *string
	Waypoints        *string
	ElevationProfile *string
	Annotations      json.RawMessage
	Alternatives     json.RawMessage
	ElevationGainM   *int
	ElevationLossM   *int
	ExternalURL      *string
	Notes            *string
	CreatedAt        time.Time
	UpdatedAt        time.Time
}

type legacyLink struct {
	ID        int
	RideID    int
	Label     string
	URL       string
	Type      string
	Required  bool
	SortOrder int
}

type legacyPlace struct {
	ID        int
	Slug      string
	Name      string
	Type      string
	Address   *string
	City      *string
	Latitude  float64
	Longitude float64
	Website   *string
	Active    bool
	CreatedAt time.Time
	UpdatedAt time.Time
	DeletedAt *time.Time
}

type legacyMapDefaults struct {
	Style       string
	Dimension   string
	LightPreset string
	UpdatedAt   time.Time
}

type sourceData struct {
	Users       []legacyUser
	Rides       []legacyRide
	Managers    []legacyManager
	Routes      []legacyRoute
	Schedules   []legacySchedule
	Occurrences []legacyOccurrence
	Links       []legacyLink
	Places      []legacyPlace
	MapDefaults *legacyMapDefaults
}

type Summary struct {
	Users                    int `json:"users"`
	Rides                    int `json:"rides"`
	Managers                 int `json:"managers"`
	SavedRoutes              int `json:"savedRoutes"`
	Schedules                int `json:"schedules"`
	OccurrenceOverrides      int `json:"occurrenceOverrides"`
	Links                    int `json:"links"`
	Places                   int `json:"places"`
	SkippedBikeShare         int `json:"skippedBikeShare"`
	SkippedUnattachedRoutes  int `json:"skippedUnattachedRoutes"`
	SkippedUnsupportedRoutes int `json:"skippedUnsupportedRoutes"`
}

func (summary Summary) JSON() ([]byte, error) {
	return json.Marshal(summary)
}
