package rides

import "testing"

func TestValidMapBoundsSupportsAntimeridian(t *testing.T) {
	if !validMapBounds(MapBounds{West: 170, South: -20, East: -170, North: 20}) {
		t.Fatal("validMapBounds() rejected antimeridian bounds")
	}
}

func TestValidMapBoundsRejectsInvalidLatitude(t *testing.T) {
	if validMapBounds(MapBounds{West: -80, South: 50, East: -79, North: 40}) {
		t.Fatal("validMapBounds() accepted inverted latitude bounds")
	}
}
