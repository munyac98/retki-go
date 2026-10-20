package routes

import (
	"encoding/json"
	"math"
)

const maxCircuitLaps = 50
const maxCircuitExportPoints = 200000

func circuitLaps(raw json.RawMessage) int {
	var annotations RouteAnnotations
	if json.Unmarshal(raw, &annotations) != nil || annotations.Laps < 1 || annotations.Laps > maxCircuitLaps {
		return 1
	}
	return annotations.Laps
}

func circuitMetrics(points []Point, raw json.RawMessage) (int, int) {
	laps := circuitLaps(raw)
	distance, gain := 0.0, 0.0
	for i := 1; i < len(points); i++ {
		distance += HaversineMeters(points[i-1], points[i])
		gain += math.Max(0, points[i].Elevation-points[i-1].Elevation)
	}
	distance *= float64(laps)
	gain *= float64(laps)
	if laps > 1 && len(points) > 1 {
		distance += HaversineMeters(points[len(points)-1], points[0]) * float64(laps-1)
		gain += math.Max(0, points[0].Elevation-points[len(points)-1].Elevation) * float64(laps-1)
	}
	return int(math.Round(distance)), int(math.Round(gain))
}
