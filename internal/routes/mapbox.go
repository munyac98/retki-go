package routes

import (
	"context"
	"encoding/json"
	"io"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
)

const mapboxCoordinatesPerRequest = 25

type Mapbox struct {
	baseURL string
	token   string
	client  *http.Client
}

func NewMapbox(baseURL, token string, client *http.Client) *Mapbox {
	return &Mapbox{baseURL: strings.TrimRight(baseURL, "/"), token: token, client: client}
}

func (router *Mapbox) Snap(ctx context.Context, waypoints []Point, rideType string) (SnappedRoute, error) {
	if rideType != "road" {
		return SnappedRoute{}, ErrUnsupported
	}
	chunks := chunkWaypoints(waypoints, mapboxCoordinatesPerRequest)
	results := make([]SnappedRoute, len(chunks))
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()

	var wait sync.WaitGroup
	var firstErr error
	var errorOnce sync.Once
	for index := range chunks {
		wait.Add(1)
		go func() {
			defer wait.Done()
			result, err := router.snapChunk(ctx, chunks[index])
			if err != nil {
				errorOnce.Do(func() {
					firstErr = err
					cancel()
				})
				return
			}
			results[index] = result
		}()
	}
	wait.Wait()
	if firstErr != nil {
		return SnappedRoute{}, firstErr
	}

	combined := SnappedRoute{Points: make([]Point, 0)}
	for _, result := range results {
		points := result.Points
		if len(combined.Points) > 0 && len(points) > 0 && samePoint(combined.Points[len(combined.Points)-1], points[0]) {
			points = points[1:]
		}
		combined.Points = append(combined.Points, points...)
		combined.DistanceM += result.DistanceM
		combined.ElevationGain += result.ElevationGain
		combined.ElevationAvailable = combined.ElevationAvailable || result.ElevationAvailable
	}
	return combined, nil
}

func (router *Mapbox) snapChunk(ctx context.Context, waypoints []Point) (SnappedRoute, error) {
	coordinates := make([]string, len(waypoints))
	for index, point := range waypoints {
		coordinates[index] = strconv.FormatFloat(point.Longitude, 'f', 6, 64) + "," +
			strconv.FormatFloat(point.Latitude, 'f', 6, 64)
	}
	endpoint, err := url.Parse(router.baseURL + "/cycling/" + strings.Join(coordinates, ";"))
	if err != nil {
		return SnappedRoute{}, ErrUnavailable
	}
	query := endpoint.Query()
	query.Set("access_token", router.token)
	query.Set("geometries", "geojson")
	query.Set("overview", "full")
	query.Set("steps", "false")
	endpoint.RawQuery = query.Encode()

	request, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint.String(), nil)
	if err != nil {
		return SnappedRoute{}, ErrUnavailable
	}
	response, err := router.client.Do(request)
	if err != nil {
		return SnappedRoute{}, ErrUnavailable
	}
	defer response.Body.Close()
	if response.StatusCode == http.StatusUnprocessableEntity || response.StatusCode == http.StatusNotFound {
		return SnappedRoute{}, ErrNoRoute
	}
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return SnappedRoute{}, ErrUnavailable
	}

	var payload struct {
		Routes []struct {
			Distance float64 `json:"distance"`
			Geometry struct {
				Coordinates [][]float64 `json:"coordinates"`
			} `json:"geometry"`
		} `json:"routes"`
	}
	decoder := json.NewDecoder(io.LimitReader(response.Body, 20<<20))
	if err := decoder.Decode(&payload); err != nil || len(payload.Routes) == 0 {
		return SnappedRoute{}, ErrNoRoute
	}
	points := make([]Point, 0, len(payload.Routes[0].Geometry.Coordinates))
	for _, coordinate := range payload.Routes[0].Geometry.Coordinates {
		if len(coordinate) < 2 {
			continue
		}
		points = append(points, Point{Longitude: coordinate[0], Latitude: coordinate[1]})
	}
	if len(points) < 2 {
		return SnappedRoute{}, ErrNoRoute
	}
	return SnappedRoute{Points: points, DistanceM: int(payload.Routes[0].Distance + 0.5)}, nil
}

func chunkWaypoints(points []Point, size int) [][]Point {
	chunks := make([][]Point, 0, (len(points)+size-2)/(size-1))
	for start := 0; start < len(points)-1; start += size - 1 {
		end := min(start+size, len(points))
		chunks = append(chunks, points[start:end])
		if end == len(points) {
			break
		}
	}
	return chunks
}

func samePoint(left, right Point) bool {
	return math.Abs(left.Latitude-right.Latitude) < 0.000001 &&
		math.Abs(left.Longitude-right.Longitude) < 0.000001
}
