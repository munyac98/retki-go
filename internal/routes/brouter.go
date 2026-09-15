package routes

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
)

type BRouter struct {
	baseURL string
	client  *http.Client
}

func NewBRouter(baseURL string, client *http.Client) *BRouter {
	return &BRouter{baseURL: strings.TrimRight(baseURL, "?"), client: client}
}

func (router *BRouter) Snap(ctx context.Context, waypoints []Point, profile string) (SnappedRoute, error) {
	endpoint, err := url.Parse(router.baseURL)
	if err != nil {
		return SnappedRoute{}, fmt.Errorf("parse BRouter URL: %w", err)
	}
	coordinates := make([]string, 0, len(waypoints))
	for _, point := range waypoints {
		coordinates = append(coordinates, strconv.FormatFloat(point.Longitude, 'f', 6, 64)+","+
			strconv.FormatFloat(point.Latitude, 'f', 6, 64))
	}
	query := endpoint.Query()
	query.Set("lonlats", strings.Join(coordinates, "|"))
	query.Set("profile", profile)
	query.Set("alternativeidx", "0")
	query.Set("format", "geojson")
	endpoint.RawQuery = query.Encode()

	request, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint.String(), nil)
	if err != nil {
		return SnappedRoute{}, fmt.Errorf("create BRouter request: %w", err)
	}
	response, err := router.client.Do(request)
	if err != nil {
		if errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
			return SnappedRoute{}, ErrUnavailable
		}
		return SnappedRoute{}, fmt.Errorf("call BRouter: %w", err)
	}
	defer response.Body.Close()
	if response.StatusCode == http.StatusNotFound || response.StatusCode == http.StatusBadRequest {
		return SnappedRoute{}, ErrNoRoute
	}
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return SnappedRoute{}, ErrUnavailable
	}
	body, err := io.ReadAll(io.LimitReader(response.Body, 20<<20))
	if err != nil {
		return SnappedRoute{}, fmt.Errorf("read BRouter response: %w", err)
	}
	var payload struct {
		Features []struct {
			Geometry struct {
				Coordinates [][]float64 `json:"coordinates"`
			} `json:"geometry"`
		} `json:"features"`
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		return SnappedRoute{}, ErrUnavailable
	}
	if len(payload.Features) == 0 || len(payload.Features[0].Geometry.Coordinates) < 2 {
		return SnappedRoute{}, ErrNoRoute
	}
	points := make([]Point, 0, len(payload.Features[0].Geometry.Coordinates))
	for _, coordinate := range payload.Features[0].Geometry.Coordinates {
		if len(coordinate) < 2 {
			continue
		}
		point := Point{Longitude: coordinate[0], Latitude: coordinate[1]}
		if len(coordinate) > 2 {
			point.Elevation = coordinate[2]
		}
		points = append(points, point)
	}
	if len(points) < 2 {
		return SnappedRoute{}, ErrNoRoute
	}
	distance, elevation := routeMetrics(points)
	return SnappedRoute{Points: points, DistanceM: distance, ElevationGain: elevation}, nil
}
