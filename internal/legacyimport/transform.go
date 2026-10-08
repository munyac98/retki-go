package legacyimport

import (
	"encoding/json"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/google/uuid"
)

var importNamespace = uuid.MustParse("a301fbe5-44b0-4aeb-bf73-d1555107d4f8")

func stableID(kind string, legacyID int) string {
	return uuid.NewSHA1(importNamespace, []byte(fmt.Sprintf("%s:%d", kind, legacyID))).String()
}

func systemOwnerID() string {
	return uuid.NewSHA1(importNamespace, []byte("system-owner")).String()
}

func value(value *string) string {
	if value == nil {
		return ""
	}
	return strings.TrimSpace(*value)
}

func normalizedTime(value *string) (string, error) {
	raw := strings.TrimSpace(valueOr(value, ""))
	for _, layout := range []string{"15:04", "15:04:05"} {
		parsed, err := time.Parse(layout, raw)
		if err == nil {
			return parsed.Format("15:04"), nil
		}
	}
	return "", fmt.Errorf("invalid start time %q", raw)
}

func normalizedScheduleTime(value *string, active bool) (string, error) {
	if value == nil || strings.TrimSpace(*value) == "" {
		if !active {
			return "", nil
		}
		return "", fmt.Errorf("active schedule has no start time")
	}
	return normalizedTime(value)
}

func valueOr[T any](input *T, fallback T) T {
	if input == nil {
		return fallback
	}
	return *input
}

func mappedRideTypes(values []string) []string {
	result := make([]string, 0, len(values))
	seen := make(map[string]bool)
	for _, item := range values {
		var mapped string
		switch strings.ToUpper(item) {
		case "ROAD":
			mapped = "road"
		case "GRAVEL":
			mapped = "gravel"
		case "MTB", "MOUNTAIN_BIKE":
			mapped = "mountain_bike"
		}
		if mapped != "" && !seen[mapped] {
			seen[mapped] = true
			result = append(result, mapped)
		}
	}
	if len(result) == 0 {
		return []string{"road"}
	}
	return result
}

func primaryRideType(values []string) string {
	return mappedRideTypes(values)[0]
}

func mappedPolicy(value string) string {
	switch strings.ToUpper(value) {
	case "NO_DROP":
		return "no_drop"
	case "DROP":
		return "drop"
	default:
		return "regroup"
	}
}

func mappedVisibility(value string) string {
	switch strings.ToUpper(value) {
	case "PRIVATE":
		return "private"
	case "UNLISTED":
		return "unlisted"
	default:
		return "public"
	}
}

func mappedRole(value string) string {
	if strings.EqualFold(value, "ADMIN") {
		return "admin"
	}
	return "user"
}

func mappedUnits(value string) string {
	if strings.EqualFold(value, "IMPERIAL") {
		return "imperial"
	}
	return "metric"
}

func mappedStatus(value string) string {
	if strings.EqualFold(value, "CANCELLED") {
		return "cancelled"
	}
	return "scheduled"
}

func mappedLinkType(value string) string {
	switch strings.ToUpper(value) {
	case "WAIVER":
		return "waiver"
	case "REGISTRATION":
		return "registration"
	case "MEMBERSHIP":
		return "membership"
	default:
		return "update"
	}
}

func mappedPlaceType(value string) (string, bool) {
	switch strings.ToUpper(value) {
	case "CAFE":
		return "cafe", true
	case "BIKE_SHOP":
		return "bike_shop", true
	case "REPAIR_STATION":
		return "repair_station", true
	default:
		return "", false
	}
}

func decodePolyline(encoded string) (json.RawMessage, int, error) {
	encoded = strings.TrimSpace(encoded)
	if encoded == "" {
		return nil, 0, fmt.Errorf("route polyline is empty")
	}
	coordinates := make([][]float64, 0)
	latitude, longitude := int64(0), int64(0)
	for index := 0; index < len(encoded); {
		latDelta, next, err := decodePolylineValue(encoded, index)
		if err != nil {
			return nil, 0, err
		}
		lngDelta, nextIndex, err := decodePolylineValue(encoded, next)
		if err != nil {
			return nil, 0, err
		}
		index = nextIndex
		latitude += latDelta
		longitude += lngDelta
		lat, lng := float64(latitude)/1e5, float64(longitude)/1e5
		if lat < -90 || lat > 90 || lng < -180 || lng > 180 {
			return nil, 0, fmt.Errorf("route polyline contains invalid coordinates")
		}
		coordinates = append(coordinates, []float64{lng, lat})
	}
	if len(coordinates) < 2 {
		return nil, 0, fmt.Errorf("route polyline has fewer than 2 points")
	}
	distance := 0.0
	for index := 1; index < len(coordinates); index++ {
		distance += coordinateDistance(coordinates[index-1], coordinates[index])
	}
	geometry, err := json.Marshal(coordinates)
	return geometry, int(math.Round(distance)), err
}

func decodeRouteGeometry(encoded string, elevationProfile *string) (json.RawMessage, int, error) {
	geometry, distance, err := decodePolyline(encoded)
	if err != nil || elevationProfile == nil || strings.TrimSpace(*elevationProfile) == "" {
		return geometry, distance, err
	}
	var coordinates [][]float64
	if err := json.Unmarshal(geometry, &coordinates); err != nil {
		return nil, 0, err
	}
	elevations, err := decodeNumberStream(*elevationProfile, 10)
	if err != nil || len(elevations) != len(coordinates) {
		return geometry, distance, nil
	}
	for index := range coordinates {
		coordinates[index] = append(coordinates[index], elevations[index])
	}
	geometry, err = json.Marshal(coordinates)
	return geometry, distance, err
}

func decodeNumberStream(encoded string, factor float64) ([]float64, error) {
	values := make([]float64, 0)
	current := int64(0)
	for index := 0; index < len(encoded); {
		delta, next, err := decodePolylineValue(encoded, index)
		if err != nil {
			return nil, err
		}
		index = next
		current += delta
		values = append(values, float64(current)/factor)
	}
	return values, nil
}

func decodePolylineValue(encoded string, index int) (int64, int, error) {
	var result int64
	var shift uint
	for {
		if index >= len(encoded) || shift > 60 {
			return 0, index, fmt.Errorf("route polyline is malformed")
		}
		value := int64(encoded[index]) - 63
		index++
		if value < 0 || value > 63 {
			return 0, index, fmt.Errorf("route polyline is malformed")
		}
		result |= (value & 0x1f) << shift
		shift += 5
		if value < 0x20 {
			break
		}
	}
	if result&1 != 0 {
		return ^(result >> 1), index, nil
	}
	return result >> 1, index, nil
}

func coordinateDistance(left, right []float64) float64 {
	const radius = 6371000.0
	leftLat, rightLat := left[1]*math.Pi/180, right[1]*math.Pi/180
	deltaLat := (right[1] - left[1]) * math.Pi / 180
	deltaLng := (right[0] - left[0]) * math.Pi / 180
	a := math.Sin(deltaLat/2)*math.Sin(deltaLat/2) + math.Cos(leftLat)*math.Cos(rightLat)*math.Sin(deltaLng/2)*math.Sin(deltaLng/2)
	return radius * 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
}

func safeMapDefaults(input legacyMapDefaults) legacyMapDefaults {
	switch input.Style {
	case "standard":
		input.Style = "streets"
	case "streets", "outdoors", "light", "dark", "satellite":
	default:
		input.Style = "outdoors"
	}
	if input.Dimension != "2d" && input.Dimension != "3d" {
		input.Dimension = "2d"
	}
	if input.LightPreset == "dawn" {
		input.LightPreset = "day"
	} else if input.LightPreset != "day" && input.LightPreset != "dusk" && input.LightPreset != "night" {
		input.LightPreset = "day"
	}
	return input
}
