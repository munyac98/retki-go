package routes

import (
	"encoding/json"
	"math"
)

func validPoint(point Point) bool {
	return !math.IsNaN(point.Latitude) && !math.IsNaN(point.Longitude) &&
		point.Latitude >= -90 && point.Latitude <= 90 && point.Longitude >= -180 && point.Longitude <= 180
}

func encodeGeometry(points []Point) (json.RawMessage, error) {
	coordinates := make([][]float64, 0, len(points))
	for _, point := range points {
		if !validPoint(point) {
			return nil, ErrInvalidInput
		}
		coordinate := []float64{point.Longitude, point.Latitude}
		if point.hasElevation || point.Elevation != 0 {
			coordinate = append(coordinate, point.Elevation)
		}
		coordinates = append(coordinates, coordinate)
	}
	return json.Marshal(coordinates)
}

func routeMetrics(points []Point) (int, int) {
	distance, elevation := 0.0, 0.0
	for index := 1; index < len(points); index++ {
		distance += HaversineMeters(points[index-1], points[index])
		elevation += knownElevationGain(points[index-1], points[index])
	}
	return int(math.Round(distance)), int(math.Round(elevation))
}

// Nonzero heights in older internal Point values remain known. Explicit zero
// needs presence information so missing heights cannot fabricate climbs.
func knownElevation(point Point) bool { return point.hasElevation || point.Elevation != 0 }

func knownElevationGain(from, to Point) float64 {
	if !knownElevation(from) || !knownElevation(to) {
		return 0
	}
	return math.Max(0, to.Elevation-from.Elevation)
}

// HaversineMeters is the great-circle distance between two points.
func HaversineMeters(left, right Point) float64 {
	const earthRadiusM = 6371000.0
	leftLat, rightLat := left.Latitude*math.Pi/180, right.Latitude*math.Pi/180
	deltaLat := (right.Latitude - left.Latitude) * math.Pi / 180
	deltaLng := (right.Longitude - left.Longitude) * math.Pi / 180
	a := math.Sin(deltaLat/2)*math.Sin(deltaLat/2) + math.Cos(leftLat)*math.Cos(rightLat)*math.Sin(deltaLng/2)*math.Sin(deltaLng/2)
	return earthRadiusM * 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
}
