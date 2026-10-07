package routes

import (
	"context"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestMapboxChunksAndStitchesLargeWaypointSets(t *testing.T) {
	var requests atomic.Int32
	client := &http.Client{Timeout: time.Second, Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
		requests.Add(1)
		if request.URL.Query().Get("access_token") != "routing-token" {
			return nil, fmt.Errorf("routing token missing from Mapbox request")
		}
		encoded := strings.TrimPrefix(request.URL.Path, "/directions/v5/mapbox/cycling/")
		coordinates := strings.Split(encoded, ";")
		if len(coordinates) > mapboxCoordinatesPerRequest {
			return nil, fmt.Errorf("Mapbox request contained %d coordinates", len(coordinates))
		}
		body := fmt.Sprintf(`{"routes":[{"distance":100,"geometry":{"coordinates":[[%s],[%s]]}}]}`,
			coordinateJSON(coordinates[0]), coordinateJSON(coordinates[len(coordinates)-1]))
		return response(http.StatusOK, body, nil), nil
	})}

	waypoints := make([]Point, 26)
	for index := range waypoints {
		waypoints[index] = Point{Latitude: 43 + float64(index)/1000, Longitude: -79 - float64(index)/1000}
	}
	router := NewMapbox("https://api.mapbox.test/directions/v5/mapbox", "routing-token", client)
	result, err := router.Snap(context.Background(), waypoints, "road")
	if err != nil {
		t.Fatalf("Snap() error = %v", err)
	}
	if requests.Load() != 2 || result.DistanceM != 200 || len(result.Points) != 3 {
		t.Fatalf("requests/distance/points = %d/%d/%d, want 2/200/3", requests.Load(), result.DistanceM, len(result.Points))
	}
	if result.ElevationAvailable {
		t.Fatal("Mapbox route unexpectedly reported elevation")
	}
}

func coordinateJSON(value string) string {
	parts := strings.Split(value, ",")
	longitude, _ := strconv.ParseFloat(parts[0], 64)
	latitude, _ := strconv.ParseFloat(parts[1], 64)
	return fmt.Sprintf("%f,%f", longitude, latitude)
}

func TestMapboxDoesNotExposeTokenInErrors(t *testing.T) {
	client := &http.Client{Timeout: time.Second, Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
		return nil, fmt.Errorf("request failed for %s", request.URL)
	})}
	router := NewMapbox("https://api.mapbox.test/directions/v5/mapbox", "do-not-log", client)
	_, err := router.Snap(context.Background(), []Point{{Latitude: 43, Longitude: -79}, {Latitude: 44, Longitude: -80}}, "road")
	if err == nil || strings.Contains(err.Error(), "do-not-log") {
		t.Fatalf("Snap() error = %q, want redacted provider error", err)
	}
}
