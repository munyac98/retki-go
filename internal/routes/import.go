package routes

import (
	"context"
	"errors"
	"math"
	"strings"

	"github.com/tkrajina/gpxgo/gpx"
)

// ImportGPX preserves the supplied geometry; it never silently snaps to new roads.
// The boolean reports whether an existing route was reused.
func (s *Service) ImportGPX(ctx context.Context, userID, name, rideType string, data []byte, creationKey string) (SavedRoute, bool, error) {
	route, err := PrepareImport(name, rideType, data, creationKey)
	if err != nil {
		return SavedRoute{}, false, err
	}
	return s.store.CreateImported(ctx, userID, route)
}

// PrepareImport validates and constructs a route before opening a save transaction.
func PrepareImport(name, rideType string, data []byte, creationKey string) (SavedRoute, error) {
	points, err := importPoints(data)
	if err != nil {
		return SavedRoute{}, err
	}
	name = strings.TrimSpace(name)
	if len(name) > 100 {
		name = strings.ToValidUTF8(name[:100], "")
	}
	waypoints := make([]Point, 0, MaxRouteWaypoints)
	step := max(1, int(math.Ceil(float64(len(points)-1)/float64(MaxRouteWaypoints-1))))
	for i := 0; i < len(points)-1; i += step {
		waypoints = append(waypoints, points[i])
	}
	waypoints = append(waypoints, points[len(points)-1])
	if creationKey != "" && !creationKeyPattern.MatchString(creationKey) {
		return SavedRoute{}, ErrInvalidInput
	}
	route, err := drawnRoute(name, rideType, points, waypoints, nil, nil)
	if err != nil {
		return SavedRoute{}, err
	}
	route.CreationKey = creationKey
	return route, nil
}
func importPoints(data []byte) ([]Point, error) {
	if len(data) > 8<<20 {
		return nil, errors.New("GPX file exceeds the 8 MiB import limit")
	}
	parsed, err := gpx.ParseBytes(data)
	if err != nil {
		return nil, ErrInvalidGPX
	}
	var chains [][]gpx.GPXPoint
	for _, track := range parsed.Tracks {
		for _, segment := range track.Segments {
			if len(segment.Points) > 0 {
				chains = append(chains, segment.Points)
			}
		}
	}
	if len(chains) == 0 {
		for _, route := range parsed.Routes {
			if len(route.Points) > 0 {
				chains = append(chains, route.Points)
			}
		}
	}
	if len(chains) != 1 {
		return nil, errors.New("GPX import requires one continuous track or route")
	}
	if len(chains[0]) < 2 || len(chains[0]) > 10000 {
		return nil, errors.New("GPX route must contain between 2 and 10,000 points")
	}
	points := make([]Point, len(chains[0]))
	for i, p := range chains[0] {
		point := Point{Latitude: p.Latitude, Longitude: p.Longitude}
		if !validPoint(point) {
			return nil, ErrInvalidGPX
		}
		if p.Elevation.NotNull() {
			point.Elevation = p.Elevation.Value()
			point.hasElevation = true
			if math.IsNaN(point.Elevation) || math.IsInf(point.Elevation, 0) {
				return nil, ErrInvalidGPX
			}
		}
		points[i] = point
	}
	return points, nil
}
