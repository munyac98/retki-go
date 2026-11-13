package routes

import (
	"context"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
)

func TestAmenityFinderOrdersStopsAlongTheRouteAndDropsFarOnes(t *testing.T) {
	var query string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		values, _ := url.ParseQuery(string(body))
		query = values.Get("data")
		_, _ = w.Write([]byte(`{"elements":[
			{"type":"node","id":1,"lat":43.2595,"lon":-79.8700,"tags":{"amenity":"cafe","name":"Bean There"}},
			{"type":"way","id":2,"center":{"lat":43.2595,"lon":-79.8700},"tags":{"amenity":"cafe","name":"Bean There"}},
			{"type":"node","id":3,"lat":43.2505,"lon":-79.8701,"tags":{"amenity":"drinking_water"}},
			{"type":"node","id":4,"lat":43.2550,"lon":-79.8600,"tags":{"shop":"convenience","name":"Far Away"}},
			{"type":"node","id":5,"lat":43.2550,"lon":-79.8700,"tags":{"amenity":"bench"}}
		]}`))
	}))
	defer server.Close()
	finder := NewAmenityFinder(server.URL, server.Client())
	route := []Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.87}}

	stops, err := finder.Find(context.Background(), route)
	if err != nil {
		t.Fatalf("Find() error = %v", err)
	}
	if !strings.Contains(query, "around:150,43.25000,-79.87000,43.26000,-79.87000") || !strings.Contains(query, `["amenity"="drinking_water"]`) {
		t.Fatalf("query = %s", query)
	}
	if len(stops) != 2 {
		t.Fatalf("stops = %+v, want water then one café (duplicate, far and irrelevant dropped)", stops)
	}
	if stops[0].Kind != "water" || stops[1].Kind != "cafe" || stops[1].Name != "Bean There" {
		t.Fatalf("stops = %+v", stops)
	}
	if stops[0].DistanceAlongM < 40 || stops[0].DistanceAlongM > 70 || stops[1].DistanceAlongM < 1020 || stops[1].DistanceAlongM > 1080 {
		t.Fatalf("distances along = %d, %d", stops[0].DistanceAlongM, stops[1].DistanceAlongM)
	}
	if stops[0].OffRouteM > 15 {
		t.Fatalf("off-route = %d m, want close to 0", stops[0].OffRouteM)
	}
}

func TestAmenityFinderRejectsBadInputAndReportsOutages(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusTooManyRequests) }))
	defer server.Close()
	finder := NewAmenityFinder(server.URL, server.Client())
	if _, err := finder.Find(context.Background(), []Point{{Latitude: 1, Longitude: 1}}); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("single point error = %v", err)
	}
	if _, err := finder.Find(context.Background(), []Point{{Latitude: 1, Longitude: 1}, {Latitude: 1.01, Longitude: 1}}); !errors.Is(err, ErrUnavailable) {
		t.Fatalf("429 error = %v, want ErrUnavailable", err)
	}
}

func TestResampleKeepsEndsAndLimit(t *testing.T) {
	points := make([]Point, 1000)
	for index := range points {
		points[index] = Point{Latitude: 43 + float64(index)*0.0001, Longitude: -79}
	}
	sampled := resample(points, 150)
	if len(sampled) != 150 || sampled[0] != points[0] || sampled[149] != points[999] {
		t.Fatalf("resample: len %d, ends %v %v", len(sampled), sampled[0], sampled[len(sampled)-1])
	}
}

func TestAmenityFinderFailsOverAndCaches(t *testing.T) {
	busy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		http.Error(w, "at capacity", http.StatusGatewayTimeout)
	}))
	defer busy.Close()
	calls := 0
	healthy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		calls++
		_, _ = w.Write([]byte(`{"elements":[{"type":"node","id":1,"lat":43.255,"lon":-79.87,"tags":{"amenity":"drinking_water"}}]}`))
	}))
	defer healthy.Close()
	finder := NewAmenityFinder(busy.URL+" , "+healthy.URL, http.DefaultClient)
	route := []Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.87}}
	for attempt := 0; attempt < 2; attempt++ {
		stops, err := finder.Find(context.Background(), route)
		if err != nil || len(stops) != 1 {
			t.Fatalf("attempt %d: stops = %+v, err = %v", attempt, stops, err)
		}
	}
	if calls != 1 {
		t.Fatalf("healthy endpoint calls = %d, want 1 (second search served from cache)", calls)
	}
}
