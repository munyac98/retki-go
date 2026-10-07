package places

import (
	"context"
	"errors"
	"math"
	"strings"
)

var ErrInvalidFilter = errors.New("invalid place filter")

type Category string

const (
	CategoryCafe          Category = "cafe"
	CategoryBikeShop      Category = "bike_shop"
	CategoryRepairStation Category = "repair_station"
)

var validCategories = map[Category]struct{}{
	CategoryCafe:          {},
	CategoryBikeShop:      {},
	CategoryRepairStation: {},
}

type Place struct {
	ID         string   `json:"id"`
	Category   Category `json:"category"`
	Name       string   `json:"name"`
	Address    string   `json:"address"`
	City       string   `json:"city"`
	WebsiteURL string   `json:"websiteUrl"`
	Latitude   float64  `json:"latitude"`
	Longitude  float64  `json:"longitude"`
	DistanceKM *float64 `json:"distanceKm,omitempty"`
}

type Filter struct {
	Query      string
	Near       string
	Categories []Category
	Latitude   *float64
	Longitude  *float64
	RadiusKM   float64
	Limit      int
	Offset     int
}

type Page struct {
	Items  []Place
	Total  int
	Limit  int
	Offset int
}

type Store interface {
	ListPublic(context.Context, Filter) (Page, error)
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func (service *Service) ListPublic(ctx context.Context, filter Filter) (Page, error) {
	filter.Query = strings.TrimSpace(filter.Query)
	filter.Near = strings.TrimSpace(filter.Near)
	if len(filter.Query) > 100 || len(filter.Near) > 100 || filter.Offset < 0 || filter.Offset > 10_000 {
		return Page{}, ErrInvalidFilter
	}
	if (filter.Latitude == nil) != (filter.Longitude == nil) {
		return Page{}, ErrInvalidFilter
	}
	if filter.Latitude != nil {
		if math.IsNaN(*filter.Latitude) || math.IsInf(*filter.Latitude, 0) ||
			math.IsNaN(*filter.Longitude) || math.IsInf(*filter.Longitude, 0) ||
			*filter.Latitude < -90 || *filter.Latitude > 90 || *filter.Longitude < -180 || *filter.Longitude > 180 {
			return Page{}, ErrInvalidFilter
		}
		if math.IsNaN(filter.RadiusKM) || math.IsInf(filter.RadiusKM, 0) ||
			(filter.RadiusKM != 0 && filter.RadiusKM < 5) || filter.RadiusKM > 100 {
			return Page{}, ErrInvalidFilter
		}
		if filter.RadiusKM == 0 {
			filter.RadiusKM = 25
		} else if filter.RadiusKM < 5 {
			return Page{}, ErrInvalidFilter
		}
	}
	if filter.Limit < 1 || filter.Limit > 100 {
		filter.Limit = 30
	}

	seen := make(map[Category]struct{}, len(filter.Categories))
	categories := make([]Category, 0, len(filter.Categories))
	for _, category := range filter.Categories {
		if _, valid := validCategories[category]; !valid {
			return Page{}, ErrInvalidFilter
		}
		if _, duplicate := seen[category]; duplicate {
			continue
		}
		seen[category] = struct{}{}
		categories = append(categories, category)
	}
	filter.Categories = categories
	return service.store.ListPublic(ctx, filter)
}

func ParseCategory(value string) (Category, bool) {
	category := Category(strings.TrimSpace(value))
	_, valid := validCategories[category]
	return category, valid
}
