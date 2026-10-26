package routes

import (
	"context"
	"net/url"
	"strconv"
	"strings"
)

const LibraryPageSize = 12

type LibraryQuery struct {
	Search, Activity, Distance, Sort string
	Page                             int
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
	switch q.Distance {
	case "short", "medium", "long":
	default:
		q.Distance = ""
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
	if q.Distance != "" {
		values.Set("distance", q.Distance)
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
