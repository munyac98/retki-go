package web

import (
	"net/url"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/rides"
)

func TestParseRideFilter(t *testing.T) {
	filter, ok := parseRideFilter(url.Values{
		"surface": {"gravel"}, "day": {"0", "6"}, "lat": {"43.25"}, "lng": {"-79.87"}, "radius": {"25"},
	})
	if !ok || filter.Latitude == nil || filter.Longitude == nil || *filter.Latitude != 43.25 || *filter.Longitude != -79.87 ||
		filter.RadiusKM != 25 || len(filter.Days) != 2 || len(filter.RideTypes) != 1 {
		t.Fatalf("parseRideFilter() = %#v, %v", filter, ok)
	}
	if _, ok := parseRideFilter(url.Values{"lat": {"43.25"}}); ok {
		t.Fatal("parseRideFilter(single coordinate) accepted invalid input")
	}
	if _, ok := parseRideFilter(url.Values{"day": {"Wednesday"}}); ok {
		t.Fatal("parseRideFilter(invalid day) accepted invalid input")
	}
}

func TestSelectPublicRideDateUsesReadableDate(t *testing.T) {
	dates := []rides.RideDate{{ID: "internal-uuid", Date: time.Date(2026, 10, 14, 0, 0, 0, 0, time.UTC)}}

	selected, ok := selectPublicRideDate(dates, "2026-10-14")
	if !ok || selected == nil || selected.ID != "internal-uuid" {
		t.Fatalf("selectPublicRideDate() = %#v, %v", selected, ok)
	}
	for _, value := range []string{"internal-uuid", "2026-14-10", "2026-10-15"} {
		if _, ok := selectPublicRideDate(dates, value); ok {
			t.Fatalf("selectPublicRideDate(%q) accepted invalid or missing date", value)
		}
	}
}
