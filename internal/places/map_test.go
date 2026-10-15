package places

import "testing"

func TestValidMapBoundsSupportsAntimeridian(t *testing.T) {
	if !validMapBounds(MapBounds{West: 170, South: -20, East: -170, North: 20}) {
		t.Fatal("validMapBounds() rejected antimeridian bounds")
	}
}

func TestValidMapBoundsRejectsInvalidLongitude(t *testing.T) {
	if validMapBounds(MapBounds{West: -181, South: 40, East: -79, North: 50}) {
		t.Fatal("validMapBounds() accepted longitude outside the globe")
	}
}
