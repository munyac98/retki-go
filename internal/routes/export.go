package routes

import (
	"encoding/json"

	"github.com/tkrajina/gpxgo/gpx"
)

func encodeGPX(route SavedRoute) ([]byte, error) {
	var coordinates [][]float64
	if err := json.Unmarshal(route.Geometry, &coordinates); err != nil || len(coordinates) < 2 {
		return nil, ErrInvalidGPX
	}

	laps := circuitLaps(route.Annotations)
	if len(coordinates)*laps > maxCircuitExportPoints {
		return nil, ErrInvalidGPX
	}
	segment := gpx.GPXTrackSegment{Points: make([]gpx.GPXPoint, 0, len(coordinates)*laps)}
	for lap := 0; lap < laps; lap++ {
		for _, coordinate := range coordinates {
			if len(coordinate) < 2 {
				return nil, ErrInvalidGPX
			}
			point := gpx.GPXPoint{Point: gpx.Point{Longitude: coordinate[0], Latitude: coordinate[1]}}
			if len(coordinate) > 2 {
				point.Elevation = *gpx.NewNullableFloat64(coordinate[2])
			}
			segment.Points = append(segment.Points, point)
		}
	}
	document := gpx.GPX{
		Version: "1.1",
		Creator: "cycling-discovery",
		Name:    route.Name,
		Tracks: []gpx.GPXTrack{{
			Name: route.Name, Type: route.RideType, Segments: []gpx.GPXTrackSegment{segment},
		}},
	}
	return document.ToXml(gpx.ToXmlParams{Version: "1.1", Indent: true})
}
