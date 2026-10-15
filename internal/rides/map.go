package rides

import (
	"context"
	"math"
	"time"
)

const maxMapPoints = 500

type MapBounds struct {
	West  float64
	South float64
	East  float64
	North float64
}

type MapFilter struct {
	Bounds MapBounds
	Zoom   float64
	From   time.Time
	To     time.Time
	PublicFilter
}

type MapPoint struct {
	ID         string    `json:"id"`
	RideName   string    `json:"group"`
	RideSlug   string    `json:"rideSlug"`
	Name       string    `json:"title"`
	Date       time.Time `json:"date"`
	StartTime  string    `json:"startTime"`
	MeetupName string    `json:"meet"`
	Latitude   float64   `json:"lat"`
	Longitude  float64   `json:"lng"`
	RideTypes  []string  `json:"rideTypes"`
	DropPolicy string    `json:"dropPolicy"`
	PaceKMH    *float64  `json:"paceKmh,omitempty"`
	DistanceKM *float64  `json:"distanceKm,omitempty"`
	ElevationM *int      `json:"elevationM,omitempty"`
}

type MapResult struct {
	Items     []MapPoint   `json:"items"`
	Clusters  []MapCluster `json:"clusters,omitempty"`
	Total     int          `json:"total"`
	Truncated bool         `json:"truncated"`
}

type MapCluster struct {
	Latitude  float64 `json:"lat"`
	Longitude float64 `json:"lng"`
	Count     int     `json:"count"`
}

type mapStore interface {
	MapPublic(context.Context, MapFilter) (MapResult, error)
}

func (service *Service) MapPublic(ctx context.Context, filter MapFilter) (MapResult, error) {
	store, ok := service.store.(mapStore)
	if !ok || !validMapBounds(filter.Bounds) || math.IsNaN(filter.Zoom) || math.IsInf(filter.Zoom, 0) || filter.Zoom < 0 || filter.Zoom > 24 {
		return MapResult{}, ErrInvalidInput
	}
	if filter.From.IsZero() {
		filter.From = time.Now().UTC().Truncate(24 * time.Hour)
	}
	if filter.To.IsZero() {
		filter.To = filter.From.AddDate(0, 0, 14)
	}
	if filter.To.Before(filter.From) || filter.To.Sub(filter.From) > 93*24*time.Hour {
		return MapResult{}, ErrInvalidInput
	}
	normalized, err := normalizePublicFilter(filter.PublicFilter)
	if err != nil {
		return MapResult{}, err
	}
	filter.PublicFilter = normalized
	filter.Limit = maxMapPoints + 1
	filter.Offset = 0
	return store.MapPublic(ctx, filter)
}

func validMapBounds(bounds MapBounds) bool {
	values := []float64{bounds.West, bounds.South, bounds.East, bounds.North}
	for _, value := range values {
		if math.IsNaN(value) || math.IsInf(value, 0) {
			return false
		}
	}
	return bounds.West >= -180 && bounds.West <= 180 && bounds.East >= -180 && bounds.East <= 180 &&
		bounds.South >= -90 && bounds.South <= 90 && bounds.North >= -90 && bounds.North <= 90 && bounds.South < bounds.North
}
