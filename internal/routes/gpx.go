package routes

import (
	"encoding/json"
	"errors"
	"math"

	"github.com/tkrajina/gpxgo/gpx"
)

var ErrInvalidGPX = errors.New("GPX must contain a route or track with at least two points")

type parsedGPX struct {
	Geometry      json.RawMessage
	DistanceM     int
	ElevationGain int
}

func parseGPX(data []byte) (parsedGPX, error) {
	document, err := gpx.ParseBytes(data)
	if err != nil {
		return parsedGPX{}, ErrInvalidGPX
	}

	coordinates := make([][]float64, 0, document.GetTrackPointsNo())
	distance := document.Length2D()
	elevationGain := document.UphillDownhill().Uphill
	for _, track := range document.Tracks {
		for _, segment := range track.Segments {
			for _, point := range segment.Points {
				coordinates = append(coordinates, routeCoordinate(point))
			}
		}
	}
	if len(coordinates) < 2 {
		distance, elevationGain = 0, 0
		for _, route := range document.Routes {
			distance += route.Length()
			var previousElevation *float64
			for _, point := range route.Points {
				coordinates = append(coordinates, routeCoordinate(point))
				if point.Elevation.NotNull() {
					current := point.Elevation.Value()
					if previousElevation != nil && current > *previousElevation {
						elevationGain += current - *previousElevation
					}
					previousElevation = &current
				} else {
					previousElevation = nil
				}
			}
		}
	}
	if len(coordinates) < 2 {
		return parsedGPX{}, ErrInvalidGPX
	}
	geometry, err := json.Marshal(coordinates)
	if err != nil {
		return parsedGPX{}, err
	}
	return parsedGPX{
		Geometry: geometry, DistanceM: int(math.Round(distance)), ElevationGain: int(math.Round(elevationGain)),
	}, nil
}

func routeCoordinate(point gpx.GPXPoint) []float64 {
	coordinate := []float64{point.Longitude, point.Latitude}
	if point.Elevation.NotNull() {
		coordinate = append(coordinate, point.Elevation.Value())
	}
	return coordinate
}
