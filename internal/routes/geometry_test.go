package routes

import (
	"encoding/json"
	"testing"
)

func TestMetricsDoNotInventElevationAcrossMissingHeights(t *testing.T) {
	var points []Point
	if err := json.Unmarshal([]byte(`[{"lng":-80,"lat":43,"elevation":0},{"lng":-79.99,"lat":43,"elevation":100},{"lng":-79.99,"lat":43.01},{"lng":-80.01,"lat":43.01,"elevation":200},{"lng":-80.01,"lat":43,"elevation":220},{"lng":-80,"lat":43,"elevation":0}]`), &points); err != nil {
		t.Fatal(err)
	}
	distance, gain := routeMetrics(points)
	if distance <= 0 || gain != 120 {
		t.Fatalf("distance/gain = %d/%d; measured rises should total 120 m", distance, gain)
	}
	_, repeatedGain := circuitMetrics(points, json.RawMessage(`{"laps":3}`))
	if repeatedGain != 360 {
		t.Fatalf("three laps gain = %d, want 360", repeatedGain)
	}
}

func TestCircuitJoinsDoNotTreatMissingHeightAsSeaLevel(t *testing.T) {
	var points []Point
	if err := json.Unmarshal([]byte(`[{"lng":-80,"lat":43},{"lng":-79.99,"lat":43,"elevation":100},{"lng":-79.99,"lat":43.01,"elevation":120},{"lng":-80,"lat":43,"elevation":100}]`), &points); err != nil {
		t.Fatal(err)
	}
	_, gain := circuitMetrics(points, json.RawMessage(`{"laps":3}`))
	if gain != 60 {
		t.Fatalf("three laps gain = %d, want only the measured 60 m", gain)
	}
}
