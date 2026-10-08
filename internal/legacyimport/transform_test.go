package legacyimport

import (
	"encoding/json"
	"math"
	"testing"
)

func TestDecodePolylineUsesTargetCoordinateOrder(t *testing.T) {
	geometry, distance, err := decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@")
	if err != nil {
		t.Fatalf("decodePolyline() error = %v", err)
	}
	var points [][]float64
	if err := json.Unmarshal(geometry, &points); err != nil {
		t.Fatalf("geometry error = %v", err)
	}
	if len(points) != 3 || math.Abs(points[0][0]-(-120.2)) > 0.00001 || math.Abs(points[0][1]-38.5) > 0.00001 {
		t.Fatalf("points = %#v, want GeoJSON-style longitude/latitude coordinates", points)
	}
	if distance <= 0 {
		t.Fatalf("distance = %d, want a measured route", distance)
	}
}

func TestValidateSourceRejectsCaseInsensitiveIdentityCollisions(t *testing.T) {
	err := validateSource(sourceData{Users: []legacyUser{
		{ID: 1, Email: "Rider@example.test"},
		{ID: 2, Email: "rider@example.test"},
	}})
	if err == nil {
		t.Fatal("validateSource() error = nil, want duplicate email error")
	}
}

func TestSafeMapDefaultsMapsLegacyNames(t *testing.T) {
	got := safeMapDefaults(legacyMapDefaults{Style: "standard", Dimension: "3d", LightPreset: "dawn"})
	if got.Style != "streets" || got.Dimension != "3d" || got.LightPreset != "day" {
		t.Fatalf("safeMapDefaults() = %#v", got)
	}
}
