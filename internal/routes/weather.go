package routes

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"
)

// WeatherSample asks for the forecast at a place and time on a planned ride.
type WeatherSample struct {
	Latitude  float64   `json:"latitude"`
	Longitude float64   `json:"longitude"`
	Time      time.Time `json:"time"`
}

// WeatherPoint is the hourly forecast nearest a sample.
type WeatherPoint struct {
	Time                     time.Time `json:"time"`
	TemperatureC             float64   `json:"temperatureC"`
	PrecipitationProbability int       `json:"precipitationProbability"`
	WindSpeedKPH             float64   `json:"windSpeedKph"`
	WindGustKPH              float64   `json:"windGustKph"`
	// WindFromDegrees is where the wind blows from, clockwise from north.
	WindFromDegrees float64 `json:"windFromDegrees"`
}

const (
	maxWeatherSamples = 12
	forecastHorizon   = 15 * 24 * time.Hour
	weatherCacheTTL   = 30 * time.Minute
)

var ErrIncompleteForecast = fmt.Errorf("%w: incomplete forecast", ErrUnavailable)

var ErrOutsideForecast = fmt.Errorf("%w: ride is outside the forecast window", ErrInvalidInput)

// WeatherClient fetches hourly forecasts from an Open-Meteo compatible API.
type WeatherClient struct {
	endpoint string
	client   *http.Client
	now      func() time.Time

	mu    sync.Mutex
	cache map[string]weatherCacheEntry
}

type weatherCacheEntry struct {
	points  []WeatherPoint
	expires time.Time
}

func NewWeatherClient(endpoint string, client *http.Client) *WeatherClient {
	return &WeatherClient{endpoint: endpoint, client: client, now: time.Now, cache: make(map[string]weatherCacheEntry)}
}

type openMeteoLocation struct {
	Hourly struct {
		Time                     []string   `json:"time"`
		Temperature              []*float64 `json:"temperature_2m"`
		PrecipitationProbability []*float64 `json:"precipitation_probability"`
		WindSpeed                []*float64 `json:"wind_speed_10m"`
		WindDirection            []*float64 `json:"wind_direction_10m"`
		WindGusts                []*float64 `json:"wind_gusts_10m"`
	} `json:"hourly"`
}

// Forecast returns one hourly forecast per sample, in order.
func (weather *WeatherClient) Forecast(ctx context.Context, samples []WeatherSample) ([]WeatherPoint, error) {
	if len(samples) == 0 || len(samples) > maxWeatherSamples {
		return nil, ErrInvalidInput
	}
	now := weather.now()
	first, last := samples[0].Time, samples[0].Time
	for _, sample := range samples {
		if !validPoint(Point{Latitude: sample.Latitude, Longitude: sample.Longitude}) || sample.Time.IsZero() {
			return nil, ErrInvalidInput
		}
		if sample.Time.Before(now.Add(-time.Hour)) || sample.Time.After(now.Add(forecastHorizon)) {
			return nil, ErrOutsideForecast
		}
		if sample.Time.Before(first) {
			first = sample.Time
		}
		if sample.Time.After(last) {
			last = sample.Time
		}
	}
	key := weatherKey(samples)
	if cached, ok := weather.cached(key, now); ok {
		return cached, nil
	}

	latitudes, longitudes := make([]string, len(samples)), make([]string, len(samples))
	for index, sample := range samples {
		latitudes[index] = strconv.FormatFloat(sample.Latitude, 'f', 4, 64)
		longitudes[index] = strconv.FormatFloat(sample.Longitude, 'f', 4, 64)
	}
	query := url.Values{
		"latitude":        {strings.Join(latitudes, ",")},
		"longitude":       {strings.Join(longitudes, ",")},
		"hourly":          {"temperature_2m,precipitation_probability,wind_speed_10m,wind_direction_10m,wind_gusts_10m"},
		"wind_speed_unit": {"kmh"},
		"timezone":        {"UTC"},
		"start_date":      {first.UTC().Format(time.DateOnly)},
		"end_date":        {last.UTC().Add(time.Hour).Format(time.DateOnly)},
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, weather.endpoint+"?"+query.Encode(), nil)
	if err != nil {
		return nil, err
	}
	request.Header.Set("Accept", "application/json")
	request.Header.Set("User-Agent", "retki-route-builder/1.0")
	response, err := weather.client.Do(request)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrUnavailable, err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%w: weather status %d", ErrUnavailable, response.StatusCode)
	}
	body, err := io.ReadAll(io.LimitReader(response.Body, 4<<20))
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrUnavailable, err)
	}
	// One location answers with an object, several with an array.
	var locations []openMeteoLocation
	if len(samples) == 1 {
		var single openMeteoLocation
		err = json.Unmarshal(body, &single)
		locations = []openMeteoLocation{single}
	} else {
		err = json.Unmarshal(body, &locations)
	}
	if err != nil || len(locations) != len(samples) {
		return nil, fmt.Errorf("%w: unexpected weather response", ErrUnavailable)
	}

	points := make([]WeatherPoint, len(samples))
	for index, sample := range samples {
		point, ok := nearestHour(locations[index], sample.Time)
		if !ok {
			return nil, fmt.Errorf("%w: no forecast for %s", ErrIncompleteForecast, sample.Time.Format(time.RFC3339))
		}
		points[index] = point
	}
	weather.store(key, points, now)
	return points, nil
}

func nearestHour(location openMeteoLocation, at time.Time) (WeatherPoint, bool) {
	hourly := location.Hourly
	target := at.UTC().Round(time.Hour)
	for index, raw := range hourly.Time {
		hour, err := time.Parse("2006-01-02T15:04", raw)
		if err != nil || !hour.Equal(target) {
			continue
		}
		temperature := valueAt(hourly.Temperature, index)
		rain := valueAt(hourly.PrecipitationProbability, index)
		wind := valueAt(hourly.WindSpeed, index)
		gust := valueAt(hourly.WindGusts, index)
		direction := valueAt(hourly.WindDirection, index)
		// A provider's null or missing value is unavailable, not a zero forecast.
		if temperature == nil || rain == nil || wind == nil || gust == nil || direction == nil {
			return WeatherPoint{}, false
		}
		return WeatherPoint{
			Time: hour.UTC(), TemperatureC: *temperature, PrecipitationProbability: int(math.Round(*rain)),
			WindSpeedKPH: *wind, WindGustKPH: *gust, WindFromDegrees: *direction,
		}, true
	}
	return WeatherPoint{}, false
}

func valueAt(values []*float64, index int) *float64 {
	if index < len(values) {
		return values[index]
	}
	return nil
}

// weatherKey groups requests by ~1 km and the forecast hour selected by nearestHour.
func weatherKey(samples []WeatherSample) string {
	var key strings.Builder
	for _, sample := range samples {
		fmt.Fprintf(&key, "%.2f,%.2f,%s;", sample.Latitude, sample.Longitude, sample.Time.UTC().Round(time.Hour).Format(time.RFC3339))
	}
	return key.String()
}

func (weather *WeatherClient) cached(key string, now time.Time) ([]WeatherPoint, bool) {
	weather.mu.Lock()
	defer weather.mu.Unlock()
	entry, ok := weather.cache[key]
	return entry.points, ok && now.Before(entry.expires)
}

func (weather *WeatherClient) store(key string, points []WeatherPoint, now time.Time) {
	weather.mu.Lock()
	defer weather.mu.Unlock()
	if len(weather.cache) >= 500 {
		for existing, entry := range weather.cache {
			if now.After(entry.expires) || len(weather.cache) >= 500 {
				delete(weather.cache, existing)
			}
		}
	}
	weather.cache[key] = weatherCacheEntry{points: points, expires: now.Add(weatherCacheTTL)}
}
