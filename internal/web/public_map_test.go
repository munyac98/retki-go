package web

import (
	"net/url"
	"testing"
)

func TestParseRideMapFilterSupportsAntimeridianBounds(t *testing.T) {
	values := url.Values{
		"west": {"170"}, "south": {"-20"}, "east": {"-170"}, "north": {"20"}, "zoom": {"4.5"},
		"surface": {"gravel"}, "from": {"2026-10-15"}, "to": {"2026-10-30"},
	}
	filter, ok := parseRideMapFilter(values)
	if !ok {
		t.Fatal("parseRideMapFilter() rejected valid antimeridian bounds")
	}
	if filter.Bounds.West != 170 || filter.Bounds.East != -170 || filter.Zoom != 4.5 {
		t.Fatalf("parseRideMapFilter() viewport = %+v zoom %v", filter.Bounds, filter.Zoom)
	}
	if len(filter.RideTypes) != 1 || filter.RideTypes[0] != "gravel" {
		t.Fatalf("parseRideMapFilter() ride types = %v", filter.RideTypes)
	}
}

func TestParseMapViewportRequiresEveryValue(t *testing.T) {
	values := url.Values{"west": {"-80"}, "south": {"43"}, "east": {"-79"}, "north": {"44"}}
	if _, _, ok := parseMapViewport(values); ok {
		t.Fatal("parseMapViewport() accepted missing zoom")
	}
	values.Set("zoom", "NaN")
	if _, _, ok := parseMapViewport(values); ok {
		t.Fatal("parseMapViewport() accepted NaN zoom")
	}
}
