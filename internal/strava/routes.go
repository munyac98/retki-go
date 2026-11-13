package strava

import (
	"context"
	"errors"
	"fmt"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"io"
	"math"
	"net/http"
	"strconv"
	"strings"
)

var ErrRoutePermission = errors.New("reconnect Strava and allow access to private routes to import routes")

const RoutePageSize = 20

// IDs stay int64 on the server and are rendered as strings, never JS numbers.
type Route struct {
	ID       int64   `json:"id"`
	Name     string  `json:"name"`
	Distance float64 `json:"distance"`
	Gain     float64 `json:"elevation_gain"`
	Type     int     `json:"type"`
	SubType  int     `json:"sub_type"`
	Athlete  athlete `json:"athlete"`
}

func (r Route) IDString() string { return strconv.FormatInt(r.ID, 10) }
func (r Route) RideType() string {
	switch {
	case r.Type == 7 || r.Type == 1 && r.SubType == 2:
		return "mountain_bike"
	case r.Type == 6 || r.Type == 1 && r.SubType == 3:
		return "gravel"
	case r.Type == 1:
		return "road"
	}
	return ""
}
func (r Route) Valid() bool {
	return r.ID > 0 && strings.TrimSpace(r.Name) != "" && !math.IsNaN(r.Distance) && !math.IsInf(r.Distance, 0) && r.Distance >= 0 && !math.IsNaN(r.Gain) && !math.IsInf(r.Gain, 0) && r.Gain >= 0
}

type RoutePage struct {
	Routes  []Route
	Page    int
	HasNext bool
}

func (s *Service) Routes(ctx context.Context, userID string, page int) (RoutePage, error) {
	if page < 1 || page > 10000 {
		return RoutePage{}, errors.New("invalid Strava route page")
	}
	credentials, athleteID, err := s.credentials(ctx, userID, true)
	if err != nil {
		if errors.Is(err, ErrReconnect) {
			s.ClearRouteCache(userID)
		}
		return RoutePage{}, err
	}
	key := routeCacheKey{userID: userID, athleteID: athleteID, page: page}
	if cached, ok := s.cachedRoutes(key); ok {
		return cached, nil
	}
	var routes []Route
	endpoint := fmt.Sprintf("%s/athletes/%d/routes?page=%d&per_page=%d", s.client.apiURL, athleteID, page, RoutePageSize)
	if err = s.client.request(ctx, http.MethodGet, endpoint, nil, credentials.Access, false, &routes); err != nil {
		if errors.Is(err, ErrReconnect) {
			s.ClearRouteCache(userID)
		}
		return RoutePage{}, err
	}
	if routes == nil {
		return RoutePage{}, errors.New("Strava returned an invalid route list")
	}
	result := RoutePage{Page: page, HasNext: len(routes) == RoutePageSize, Routes: []Route{}}
	for _, route := range routes {
		if !route.Valid() {
			return RoutePage{}, errors.New("Strava returned incomplete route details")
		}
		if route.RideType() != "" {
			result.Routes = append(result.Routes, route)
		}
	}
	if err = s.cacheRoutes(ctx, key, result); err != nil {
		return RoutePage{}, err
	}
	return result, nil
}
func (s *Service) RouteGPX(ctx context.Context, userID string, id int64) (Route, []byte, error) {
	if id <= 0 {
		return Route{}, nil, errors.New("invalid Strava route ID")
	}
	credentials, athleteID, err := s.credentials(ctx, userID, true)
	if err != nil {
		if errors.Is(err, ErrReconnect) {
			s.ClearRouteCache(userID)
		}
		return Route{}, nil, err
	}
	endpoint := fmt.Sprintf("%s/routes/%d", s.client.apiURL, id)
	var route Route
	if err = s.client.request(ctx, http.MethodGet, endpoint, nil, credentials.Access, false, &route); err != nil {
		var apiError *APIError
		if errors.Is(err, ErrReconnect) || errors.As(err, &apiError) && (apiError.Status == 404 || apiError.Status == 410) {
			s.ClearRouteCache(userID)
		}
		return route, nil, err
	}
	if !route.Valid() || route.ID != id || route.Athlete.ID != athleteID || route.RideType() == "" {
		var apiError *APIError
		if errors.Is(err, ErrReconnect) || errors.As(err, &apiError) && (apiError.Status == 404 || apiError.Status == 410) {
			s.ClearRouteCache(userID)
		}
		return route, nil, errors.New("only your own cycling routes can be imported")
	}
	response, err := s.client.do(ctx, http.MethodGet, endpoint+"/export_gpx", nil, false, credentials.Access, false)
	if err != nil {
		var apiError *APIError
		if errors.Is(err, ErrReconnect) || errors.As(err, &apiError) && (apiError.Status == 404 || apiError.Status == 410) {
			s.ClearRouteCache(userID)
		}
		return route, nil, err
	}
	defer response.Body.Close()
	const limit = 8 << 20
	body, err := io.ReadAll(io.LimitReader(response.Body, limit+1))
	if err != nil {
		var apiError *APIError
		if errors.Is(err, ErrReconnect) || errors.As(err, &apiError) && (apiError.Status == 404 || apiError.Status == 410) {
			s.ClearRouteCache(userID)
		}
		return route, nil, errors.New("Strava route download was interrupted; try again")
	}
	if len(body) > limit {
		var apiError *APIError
		if errors.Is(err, ErrReconnect) || errors.As(err, &apiError) && (apiError.Status == 404 || apiError.Status == 410) {
			s.ClearRouteCache(userID)
		}
		return route, nil, errors.New("this Strava route exceeds the 8 MiB import limit")
	}
	return route, body, nil
}

type ImportInfo struct {
	Key     string
	RouteID string
	Deleted bool
}

// Stable source keys make repeated bulk imports skip existing copies, including edited ones.
func (s *Service) ImportInfo(ctx context.Context, userID string, id int64) (ImportInfo, error) {
	var info ImportInfo
	var athleteID int64
	var scope string
	if id <= 0 {
		return info, errors.New("invalid Strava route ID")
	}
	err := s.pool.QueryRow(ctx, "SELECT athlete_id,granted_scope FROM strava_connections WHERE user_id=$1", userID).Scan(&athleteID, &scope)
	if errors.Is(err, pgx.ErrNoRows) {
		return info, ErrNotConnected
	}
	if err != nil {
		return info, err
	}
	if scope != "read_all" {
		return info, ErrRoutePermission
	}
	info.Key = uuid.NewSHA1(uuid.NameSpaceURL, []byte(fmt.Sprintf("retki:strava:%s:%d:%d", userID, athleteID, id))).String()
	err = s.pool.QueryRow(ctx, "SELECT id::text,deleted_at IS NOT NULL FROM routes WHERE owner_id=$1 AND creation_key=$2::uuid", userID, info.Key).Scan(&info.RouteID, &info.Deleted)
	if errors.Is(err, pgx.ErrNoRows) {
		return info, nil
	}
	return info, err
}
