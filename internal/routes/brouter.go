package routes

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"
)

type BRouter struct {
	surfaceObserver func(SurfaceReport)
	baseURL         string
	client          *http.Client
	strictPlanning  bool
	profileMu       sync.Mutex
	roadProfile     string
	profileExpires  time.Time
	profileRejected time.Time
}

const maxRoutingAttempts = 2

func NewBRouter(baseURL string, client *http.Client) *BRouter {
	return &BRouter{baseURL: strings.TrimRight(baseURL, "?"), client: client}
}

func NewPlanningBRouter(baseURL string, client *http.Client) *BRouter {
	router := NewBRouter(baseURL, client)
	router.strictPlanning = true
	return router
}

func (router *BRouter) Snap(ctx context.Context, waypoints []Point, rideType string) (SnappedRoute, error) {
	if router.strictPlanning && rideType == "road" {
		return router.snap(ctx, waypoints, rideType, planningProfileOptions(rideType, "balanced", false), maxRoutingAttempts, true)
	}
	return router.snap(ctx, waypoints, rideType, nil, maxRoutingAttempts, false)
}

// RoundTrip uses BRouter’s native loop search, with no retry multiplication.
func (router *BRouter) RoundTrip(ctx context.Context, start Point, radius, heading int, rideType string) (SnappedRoute, error) {
	if !validPoint(start) || radius < 100 || radius > 50000 || heading < 0 || heading >= 360 || !validRideType(rideType) {
		return SnappedRoute{}, ErrInvalidInput
	}
	return router.RoundTripPreferred(ctx, start, radius, heading, rideType, "", false)
}
func (router *BRouter) RoundTripPreferred(ctx context.Context, start Point, radius, heading int, rideType, preference string, quiet bool) (SnappedRoute, error) {
	if !validPoint(start) || radius < 100 || radius > 50000 || heading < 0 || heading >= 360 || !validRideType(rideType) || !listedPlanPreference(preference) {
		return SnappedRoute{}, ErrInvalidInput
	}
	extra := url.Values{"lonlats": {strconv.FormatFloat(start.Longitude, 'f', 6, 64) + "," + strconv.FormatFloat(start.Latitude, 'f', 6, 64) + ",r"}, "roundTripDistance": {strconv.Itoa(radius)}, "roundTripStartDirection": {strconv.Itoa(heading)}, "roundTripPoints": {"5"}}
	for key, values := range planningProfileOptions(rideType, preference, quiet) {
		extra[key] = values
	}
	return router.snap(ctx, []Point{start}, rideType, extra, 1, rideType == "road")
}

func (router *BRouter) snap(ctx context.Context, waypoints []Point, rideType string, extra url.Values, attempts int, checkRoad bool) (SnappedRoute, error) {
	if checkRoad && router.strictPlanning {
		profile, err := router.planningRoadProfile(ctx)
		if err != nil {
			return SnappedRoute{}, err
		}
		extra.Set("profile", profile)
	}
	endpoint, err := url.Parse(router.baseURL)
	if err != nil {
		return SnappedRoute{}, ErrUnavailable
	}
	coordinates := make([]string, 0, len(waypoints))
	for _, point := range waypoints {
		coordinates = append(coordinates, strconv.FormatFloat(point.Longitude, 'f', 6, 64)+","+
			strconv.FormatFloat(point.Latitude, 'f', 6, 64))
	}
	query := endpoint.Query()
	query.Set("lonlats", strings.Join(coordinates, "|"))
	query.Set("profile", brouterProfile(rideType))
	query.Set("alternativeidx", "0")
	query.Set("format", "geojson")
	for key, values := range extra {
		query[key] = values
	}
	endpoint.RawQuery = query.Encode()

	var response *http.Response
	for attempt := 0; attempt < attempts; attempt++ {
		request, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint.String(), nil)
		if err != nil {
			return SnappedRoute{}, ErrUnavailable
		}
		response, err = router.client.Do(request)
		if err == nil && !retryableRoutingStatus(response.StatusCode) {
			break
		}
		if err != nil && (errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded)) {
			return SnappedRoute{}, ErrUnavailable
		}
		if attempt == attempts-1 {
			if err != nil {
				return SnappedRoute{}, ErrUnavailable
			}
			break
		}
		delay := 100 * time.Millisecond
		if response != nil {
			delay = routingRetryDelay(response, delay)
			_, _ = io.Copy(io.Discard, io.LimitReader(response.Body, 4<<10))
			response.Body.Close()
		}
		select {
		case <-ctx.Done():
			return SnappedRoute{}, ErrUnavailable
		case <-time.After(delay):
		}
	}
	if response == nil {
		return SnappedRoute{}, ErrUnavailable
	}
	defer response.Body.Close()
	if response.StatusCode == http.StatusNotFound || response.StatusCode == http.StatusBadRequest {
		if checkRoad && router.strictPlanning {
			body, _ := io.ReadAll(io.LimitReader(response.Body, 4096))
			// Custom profiles can be removed upstream before our local TTL.
			// Forget the rejected ID so the next bounded attempt can restore it.
			if strings.Contains(strings.ToLower(string(body)), "profile") {
				router.forgetRoadProfile(query.Get("profile"))
				return SnappedRoute{}, ErrUnavailable
			}
		}
		return SnappedRoute{}, ErrNoRoute
	}
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return SnappedRoute{}, ErrUnavailable
	}
	body, err := io.ReadAll(io.LimitReader(response.Body, 8<<20))
	if err != nil {
		return SnappedRoute{}, ErrUnavailable
	}
	var payload struct {
		Features []struct {
			Properties struct {
				Messages [][]string `json:"messages"`
			} `json:"properties"`
			Geometry struct {
				Coordinates [][]float64 `json:"coordinates"`
			} `json:"geometry"`
		} `json:"features"`
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		return SnappedRoute{}, ErrUnavailable
	}
	if len(payload.Features) == 0 || len(payload.Features[0].Geometry.Coordinates) < 2 || len(payload.Features[0].Geometry.Coordinates) > 10000 {
		return SnappedRoute{}, ErrNoRoute
	}
	if checkRoad && unsuitableRoadTags(payload.Features[0].Properties.Messages) {
		return SnappedRoute{}, ErrNoRoute
	}
	points := make([]Point, 0, len(payload.Features[0].Geometry.Coordinates))
	elevationAvailable := true
	for _, coordinate := range payload.Features[0].Geometry.Coordinates {
		if len(coordinate) < 2 {
			return SnappedRoute{}, ErrUnavailable
		}
		point := Point{Longitude: coordinate[0], Latitude: coordinate[1]}
		if !finiteCoordinate(point) {
			return SnappedRoute{}, ErrUnavailable
		}
		if len(coordinate) > 2 {
			point.Elevation = coordinate[2]
		} else {
			elevationAvailable = false
		}
		points = append(points, point)
	}
	if len(points) < 2 {
		return SnappedRoute{}, ErrNoRoute
	}
	distance, elevation := routeMetrics(points)
	surfaces := brouterSurfaces(points, payload.Features[0].Properties.Messages)
	if surfaces != nil && router.surfaceObserver != nil {
		router.surfaceObserver(*surfaces)
	}
	return SnappedRoute{Points: points, DistanceM: distance, ElevationGain: elevation, ElevationAvailable: elevationAvailable, Surface: surfaces}, nil
}

func brouterProfile(rideType string) string {
	switch rideType {
	case "road":
		return "fastbike"
	case "mountain_bike":
		return "mtb"
	default:
		return "trekking"
	}
}

func retryableRoutingStatus(status int) bool {
	return status == http.StatusTooManyRequests || status == http.StatusBadGateway ||
		status == http.StatusServiceUnavailable || status == http.StatusGatewayTimeout
}

func routingRetryDelay(response *http.Response, fallback time.Duration) time.Duration {
	value := strings.TrimSpace(response.Header.Get("Retry-After"))
	if seconds, err := strconv.Atoi(value); err == nil && seconds >= 0 {
		return min(time.Duration(seconds)*time.Second, time.Second)
	}
	if retryAt, err := http.ParseTime(value); err == nil {
		return min(max(time.Until(retryAt), 0), time.Second)
	}
	return fallback
}

func (router *BRouter) SnapPreferred(ctx context.Context, points []Point, rideType, preference string, quiet bool) (SnappedRoute, error) {
	if !validRideType(rideType) || !listedPlanPreference(preference) {
		return SnappedRoute{}, ErrInvalidInput
	}
	return router.snap(ctx, points, rideType, planningProfileOptions(rideType, preference, quiet), 1, rideType == "road")
}

func planningProfileOptions(rideType, preference string, quiet bool) url.Values {
	extra := url.Values{"profile:allow_steps": {"0"}, "profile:allow_ferries": {"0"}}
	if rideType == "road" {
		// These apply to loop generation AND subsequent stop/detour routing.
		extra.Set("profile:consider_town", "1")
		extra.Set("profile:consider_traffic", "0.5")
		extra.Set("profile:correctMisplacedViaPoints", "1")
		extra.Set("profile:correctMisplacedViaPointsDistance", "400")
		if quiet || preference == "quiet" {
			extra.Set("profile", "fastbike-verylowtraffic")
			extra.Set("profile:consider_traffic", "1")
		}
	} else if quiet || preference == "quiet" {
		extra.Set("profile:avoid_unsafe", "1")
	}

	// Never use negative elevation costs: they can reward artificial detours.
	// These native overrides apply to loop search, saved seeds and stop detours.
	if preference == "less_climbing" {
		extra.Set("profile:consider_elevation", "1")
		extra.Set("profile:uphillcost", "100")
		extra.Set("profile:uphillcutoff", "0.5")
	} else if preference == "more_climbing" {
		extra.Set("profile:consider_elevation", "0")
		extra.Set("profile:uphillcost", "0")
		extra.Set("profile:downhillcost", "0")
	}
	return extra
}
