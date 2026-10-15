package places

import (
	"context"
	"math"
)

const maxMapPlaces = 500

type MapBounds struct {
	West  float64
	South float64
	East  float64
	North float64
}

type MapFilter struct {
	Bounds     MapBounds
	Zoom       float64
	Query      string
	Categories []Category
}

type MapResult struct {
	Items     []Place      `json:"items"`
	Clusters  []MapCluster `json:"clusters,omitempty"`
	Total     int          `json:"total"`
	Truncated bool         `json:"truncated"`
}

type MapCluster struct {
	Latitude  float64 `json:"latitude"`
	Longitude float64 `json:"longitude"`
	Count     int     `json:"count"`
}

type mapStore interface {
	MapPublic(context.Context, MapFilter) (MapResult, error)
}

func (service *Service) MapPublic(ctx context.Context, filter MapFilter) (MapResult, error) {
	store, ok := service.store.(mapStore)
	if !ok || !validMapBounds(filter.Bounds) || math.IsNaN(filter.Zoom) || math.IsInf(filter.Zoom, 0) || filter.Zoom < 0 || filter.Zoom > 24 {
		return MapResult{}, ErrInvalidFilter
	}
	normalized, err := service.normalizeFilter(Filter{Query: filter.Query, Categories: filter.Categories, Limit: maxMapPlaces})
	if err != nil {
		return MapResult{}, err
	}
	filter.Query, filter.Categories = normalized.Query, normalized.Categories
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
