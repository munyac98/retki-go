package routes

import (
	"encoding/json"
	"errors"

	"github.com/tkrajina/gpxgo/gpx"
)

var ErrInvalidGPX = errors.New("GPX must contain a route or track with at least two points")

func encodeGPX(route SavedRoute) ([]byte, error) {
	var coordinates [][]float64
	if err := json.Unmarshal(route.Geometry, &coordinates); err != nil || len(coordinates) < 2 {
		return nil, ErrInvalidGPX
	}

	points := make([]Point, len(coordinates))
	for i, coordinate := range coordinates {
		if len(coordinate) < 2 {
			return nil, ErrInvalidGPX
		}
		points[i] = Point{Longitude: coordinate[0], Latitude: coordinate[1]}
		if len(coordinate) > 2 {
			points[i].Elevation = coordinate[2]
			points[i].hasElevation = true
		}
	}
	var annotations RouteAnnotations
	if len(route.Annotations) > 0 && json.Unmarshal(route.Annotations, &annotations) != nil {
		return nil, ErrInvalidGPX
	}
	plan, err := makeCircuitPlan(points, annotations)
	if err != nil {
		return nil, ErrInvalidGPX
	}
	segment := gpx.GPXTrackSegment{Points: make([]gpx.GPXPoint, 0, plan.count)}
	appendPoint := func(p Point) {
		point := gpx.GPXPoint{Point: gpx.Point{Longitude: p.Longitude, Latitude: p.Latitude}}
		if p.hasElevation {
			point.Elevation = *gpx.NewNullableFloat64(p.Elevation)
		}
		segment.Points = append(segment.Points, point)
	}
	for _, span := range plan.spans {
		appendPoint(span.start)
		for _, p := range points[span.first:span.after] {
			appendPoint(p)
		}
		appendPoint(span.end)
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
