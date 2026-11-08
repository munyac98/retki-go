package routes

import "encoding/json"

// A supplied zero is a real height. Preserve it without treating missing
// heights as measured sea level.
func (point *Point) UnmarshalJSON(data []byte) error {
	type plain Point
	var value struct {
		*plain
		Elevation *float64 `json:"elevation"`
	}
	decoded := Point{}
	value.plain = (*plain)(&decoded)
	if err := json.Unmarshal(data, &value); err != nil {
		return err
	}
	if value.Elevation != nil {
		decoded.Elevation = *value.Elevation
		decoded.hasElevation = true
	}
	*point = decoded
	return nil
}

func (point Point) MarshalJSON() ([]byte, error) {
	type plain Point
	var elevation *float64
	if point.hasElevation || point.Elevation != 0 {
		elevation = &point.Elevation
	}
	return json.Marshal(struct {
		plain
		Elevation *float64 `json:"elevation,omitempty"`
	}{plain(point), elevation})
}

// routeJSONPoints preserves sea-level zero when the provider returned heights, and
// omits unknown heights rather than turning an unavailable profile into a flat one.
func routeJSONPoints(route SnappedRoute) []Point {
	points := append([]Point{}, route.Points...)
	for index := range points {
		points[index].hasElevation = route.ElevationAvailable
		if !route.ElevationAvailable {
			points[index].Elevation = 0
		}
	}
	return points
}
func (route SnappedRoute) MarshalJSON() ([]byte, error) {
	type plain SnappedRoute
	return json.Marshal(struct {
		plain
		Points []Point `json:"points"`
	}{plain(route), routeJSONPoints(route)})
}
