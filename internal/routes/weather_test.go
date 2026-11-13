package routes

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestWeatherForecastPicksNearestHourPerSampleAndCaches(t *testing.T) {
	calls, query := 0, ""
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		query = r.URL.RawQuery
		hourly := `{"hourly":{"time":["2026-11-13T14:00","2026-11-13T15:00","2026-11-13T16:00"],
			"temperature_2m":[6,7,5],"precipitation_probability":[10,20,40],
			"wind_speed_10m":[12,18,24],"wind_direction_10m":[270,280,290],"wind_gusts_10m":[20,30,40]}}`
		_, _ = w.Write([]byte("[" + hourly + "," + hourly + "]"))
	}))
	defer server.Close()
	weather := NewWeatherClient(server.URL, server.Client())
	weather.now = func() time.Time { return time.Date(2026, 11, 13, 9, 0, 0, 0, time.UTC) }
	samples := []WeatherSample{
		{Latitude: 43.25, Longitude: -79.87, Time: time.Date(2026, 11, 13, 14, 10, 0, 0, time.UTC)},
		{Latitude: 43.30, Longitude: -79.80, Time: time.Date(2026, 11, 13, 15, 50, 0, 0, time.UTC)},
	}
	points, err := weather.Forecast(context.Background(), samples)
	if err != nil {
		t.Fatalf("Forecast() error = %v", err)
	}
	if points[0].WindSpeedKPH != 12 || points[0].WindFromDegrees != 270 || points[1].WindSpeedKPH != 24 || points[1].PrecipitationProbability != 40 {
		t.Fatalf("points = %+v, want 14:00 and 16:00 hours", points)
	}
	if !strings.Contains(query, "latitude=43.2500%2C43.3000") || !strings.Contains(query, "start_date=2026-11-13") || !strings.Contains(query, "wind_speed_unit=kmh") {
		t.Fatalf("query = %s", query)
	}
	if _, err := weather.Forecast(context.Background(), samples); err != nil || calls != 1 {
		t.Fatalf("second call: err %v, upstream calls %d, want served from cache", err, calls)
	}
}

func TestWeatherForecastRejectsRidesOutsideTheForecast(t *testing.T) {
	weather := NewWeatherClient("http://unused.invalid", http.DefaultClient)
	weather.now = func() time.Time { return time.Date(2026, 11, 13, 9, 0, 0, 0, time.UTC) }
	far := []WeatherSample{{Latitude: 43.25, Longitude: -79.87, Time: time.Date(2026, 12, 25, 9, 0, 0, 0, time.UTC)}}
	if _, err := weather.Forecast(context.Background(), far); !errors.Is(err, ErrOutsideForecast) || !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("far future error = %v, want ErrOutsideForecast", err)
	}
	if _, err := weather.Forecast(context.Background(), nil); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("empty samples error = %v", err)
	}
}
