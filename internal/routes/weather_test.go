package routes

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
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

func TestWeatherCacheUsesTheSelectedForecastHour(t *testing.T) {
	calls := 0
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		fmt.Fprint(w, `{"hourly":{"time":["2026-11-13T14:00","2026-11-13T15:00"],"temperature_2m":[6,9],"precipitation_probability":[0,70],"wind_speed_10m":[10,30],"wind_direction_10m":[90,270],"wind_gusts_10m":[12,40]}}`)
	}))
	defer server.Close()
	weather := NewWeatherClient(server.URL, server.Client())
	weather.now = func() time.Time { return time.Date(2026, 11, 13, 9, 0, 0, 0, time.UTC) }
	forecast := func(minute int) WeatherPoint {
		t.Helper()
		points, err := weather.Forecast(context.Background(), []WeatherSample{{Latitude: 43.25, Longitude: -79.87, Time: time.Date(2026, 11, 13, 14, minute, 0, 0, time.UTC)}})
		if err != nil {
			t.Fatal(err)
		}
		return points[0]
	}
	if point := forecast(10); point.Time.Hour() != 14 || point.WindFromDegrees != 90 {
		t.Fatalf("early forecast=%+v", point)
	}
	if point := forecast(50); point.Time.Hour() != 15 || point.WindFromDegrees != 270 {
		t.Fatalf("later start reused earlier weather: %+v", point)
	}
	if point := forecast(30); point.Time.Hour() != 15 {
		t.Fatalf("half-hour tie must match the cache's rounding: %+v", point)
	}
	if point := forecast(40); point.Time.Hour() != 15 {
		t.Fatalf("same forecast hour=%+v", point)
	}
	if calls != 2 {
		t.Fatalf("upstream calls=%d, want two forecast hours with later requests cached", calls)
	}
}

func TestWeatherRejectsIncompleteDataWithoutCachingIt(t *testing.T) {
	for _, field := range []string{"temperature_2m", "precipitation_probability", "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m"} {
		for _, missing := range []string{"null", "empty", "absent"} {
			t.Run(field+"/"+missing, func(t *testing.T) {
				calls := 0
				server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
					calls++
					hourly := map[string]any{"time": []string{"2026-11-13T14:00"}}
					for _, name := range []string{"temperature_2m", "precipitation_probability", "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m"} {
						hourly[name] = []float64{0}
					}
					if calls == 1 {
						switch missing {
						case "null":
							hourly[field] = []any{nil}
						case "empty":
							hourly[field] = []float64{}
						case "absent":
							delete(hourly, field)
						}
					}
					json.NewEncoder(w).Encode(map[string]any{"hourly": hourly})
				}))
				defer server.Close()
				weather := NewWeatherClient(server.URL, server.Client())
				weather.now = func() time.Time { return time.Date(2026, 11, 13, 9, 0, 0, 0, time.UTC) }
				samples := []WeatherSample{{Latitude: 43.25, Longitude: -79.87, Time: time.Date(2026, 11, 13, 14, 10, 0, 0, time.UTC)}}
				if points, err := weather.Forecast(context.Background(), samples); !errors.Is(err, ErrUnavailable) || points != nil {
					t.Fatalf("incomplete response: points=%+v err=%v", points, err)
				}
				points, err := weather.Forecast(context.Background(), samples)
				if err != nil || calls != 2 || points[0].TemperatureC != 0 || points[0].PrecipitationProbability != 0 || points[0].WindSpeedKPH != 0 {
					t.Fatalf("valid zero forecast: points=%+v calls=%d err=%v", points, calls, err)
				}
			})
		}
	}
}

func TestWeatherDoesNotSubstituteAnAdjacentForecastHour(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, `{"hourly":{"time":["2026-11-13T13:00","2026-11-13T15:00"],"temperature_2m":[6,9],"precipitation_probability":[0,70],"wind_speed_10m":[10,30],"wind_direction_10m":[90,270],"wind_gusts_10m":[12,40]}}`)
	}))
	defer server.Close()
	weather := NewWeatherClient(server.URL, server.Client())
	weather.now = func() time.Time { return time.Date(2026, 11, 13, 9, 0, 0, 0, time.UTC) }
	_, err := weather.Forecast(context.Background(), []WeatherSample{{Latitude: 43.25, Longitude: -79.87, Time: time.Date(2026, 11, 13, 14, 15, 0, 0, time.UTC)}})
	if !errors.Is(err, ErrUnavailable) {
		t.Fatalf("missing target hour should be unavailable, got %v", err)
	}
}
