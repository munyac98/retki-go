package routes

import (
	"context"
	"net/url"
	"strconv"
	"strings"
)

const LibraryPageSize = 12

type LibraryQuery struct {
	Search, Activity, Sort string
	MinKM, MaxKM, Page     int
}

func (q LibraryQuery) Normalize() LibraryQuery {
	q.Search = strings.TrimSpace(q.Search)
	if text := []rune(q.Search); len(text) > 100 {
		q.Search = string(text[:100])
	}
	switch q.Activity {
	case "road", "gravel", "mountain_bike":
	default:
		q.Activity = ""
	}
	q.MinKM = max(0, min(10000, q.MinKM))
	q.MaxKM = max(0, min(10000, q.MaxKM))
	if q.MaxKM > 0 && q.MinKM > q.MaxKM {
		q.MinKM, q.MaxKM = q.MaxKM, q.MinKM
	}
	switch q.Sort {
	case "name", "distance", "climbing":
	default:
		q.Sort = "recent"
	}
	if q.Page < 1 {
		q.Page = 1
	}
	if q.Page > 10000 {
		q.Page = 10000
	}
	return q
}

func (q LibraryQuery) URL(path string, page int) string {
	values := url.Values{}
	if q.Search != "" {
		values.Set("q", q.Search)
	}
	if q.Activity != "" {
		values.Set("activity", q.Activity)
	}
	if q.MinKM > 0 {
		values.Set("min_km", strconv.Itoa(q.MinKM))
	}
	if q.MaxKM > 0 {
		values.Set("max_km", strconv.Itoa(q.MaxKM))
	}
	if q.Sort != "recent" && q.Sort != "" {
		values.Set("sort", q.Sort)
	}
	if page > 1 {
		values.Set("page", strconv.Itoa(page))
	}
	if len(values) == 0 {
		return path
	}
	return path + "?" + values.Encode()
}

type LibraryPage struct {
	Routes  []SavedRoute
	HasNext bool
	Query   LibraryQuery
}

func (service *Service) ListLibrary(ctx context.Context, userID, rideID string, admin bool, q LibraryQuery) (LibraryPage, error) {
	return service.store.ListLibrary(ctx, userID, rideID, admin, q.Normalize())
}

func (service *Service) ResolveReference(ctx context.Context, userID, rideID, reference string, admin bool) (SavedRoute, error) {
	return service.store.ResolveReference(ctx, userID, rideID, reference, admin)
}
