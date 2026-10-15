package geocoding

import (
	"context"
	"io"
	"net/http"
	"strings"
	"testing"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (function roundTripFunc) RoundTrip(request *http.Request) (*http.Response, error) {
	return function(request)
}

func TestMapboxLookupCachesCoordinates(t *testing.T) {
	requests := 0
	client := &http.Client{Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
		requests++
		if request.URL.Query().Get("access_token") != "token" || request.URL.Query().Get("q") != "123 Main St" {
			t.Fatalf("query = %q", request.URL.RawQuery)
		}
		return &http.Response{
			StatusCode: http.StatusOK,
			Body:       io.NopCloser(strings.NewReader(`{"features":[{"geometry":{"coordinates":[-79.87,43.25]}}]}`)),
			Header:     make(http.Header),
		}, nil
	})}

	geocoder := NewMapbox("https://geocode.example.test", "token", client)
	for range 2 {
		coordinates, err := geocoder.Lookup(context.Background(), " 123  Main St ")
		if err != nil || coordinates.Latitude != 43.25 || coordinates.Longitude != -79.87 {
			t.Fatalf("Lookup() = %#v, %v", coordinates, err)
		}
	}
	if requests != 1 {
		t.Fatalf("requests = %d, want 1", requests)
	}
}
