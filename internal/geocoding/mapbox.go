package geocoding

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

var ErrNotFound = errors.New("address not found")

type Coordinates struct {
	Latitude  float64
	Longitude float64
}

type cacheEntry struct {
	coordinates Coordinates
	expiresAt   time.Time
}

type Mapbox struct {
	endpoint string
	token    string
	client   *http.Client
	mu       sync.Mutex
	cache    map[string]cacheEntry
}

func NewMapbox(endpoint, token string, client *http.Client) *Mapbox {
	return &Mapbox{endpoint: strings.TrimRight(endpoint, "/"), token: token, client: client, cache: make(map[string]cacheEntry)}
}

func (geocoder *Mapbox) Lookup(ctx context.Context, address string) (Coordinates, error) {
	normalizedAddress := strings.Join(strings.Fields(address), " ")
	key := strings.ToLower(normalizedAddress)
	if key == "" {
		return Coordinates{}, ErrNotFound
	}
	geocoder.mu.Lock()
	if cached, ok := geocoder.cache[key]; ok && time.Now().Before(cached.expiresAt) {
		geocoder.mu.Unlock()
		return cached.coordinates, nil
	}
	geocoder.mu.Unlock()

	requestURL, err := url.Parse(geocoder.endpoint)
	if err != nil {
		return Coordinates{}, fmt.Errorf("parse geocoding endpoint: %w", err)
	}
	query := requestURL.Query()
	query.Set("q", normalizedAddress)
	query.Set("limit", "1")
	query.Set("types", "address,poi,place,locality,neighborhood")
	query.Set("access_token", geocoder.token)
	requestURL.RawQuery = query.Encode()
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, requestURL.String(), nil)
	if err != nil {
		return Coordinates{}, fmt.Errorf("create geocoding request: %w", err)
	}
	response, err := geocoder.client.Do(request)
	if err != nil {
		return Coordinates{}, fmt.Errorf("geocode address: %w", err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		_, _ = io.Copy(io.Discard, io.LimitReader(response.Body, 4<<10))
		return Coordinates{}, fmt.Errorf("geocode address: unexpected status %d", response.StatusCode)
	}
	var payload struct {
		Features []struct {
			Geometry struct {
				Coordinates []float64 `json:"coordinates"`
			} `json:"geometry"`
		} `json:"features"`
	}
	decoder := json.NewDecoder(io.LimitReader(response.Body, 1<<20))
	if err := decoder.Decode(&payload); err != nil {
		return Coordinates{}, fmt.Errorf("decode geocoding response: %w", err)
	}
	if len(payload.Features) == 0 || len(payload.Features[0].Geometry.Coordinates) < 2 {
		return Coordinates{}, ErrNotFound
	}
	coordinates := Coordinates{Longitude: payload.Features[0].Geometry.Coordinates[0], Latitude: payload.Features[0].Geometry.Coordinates[1]}
	if coordinates.Latitude < -90 || coordinates.Latitude > 90 || coordinates.Longitude < -180 || coordinates.Longitude > 180 {
		return Coordinates{}, ErrNotFound
	}
	geocoder.mu.Lock()
	if len(geocoder.cache) >= 1000 {
		for address, cached := range geocoder.cache {
			if time.Now().After(cached.expiresAt) {
				delete(geocoder.cache, address)
			}
		}
		if len(geocoder.cache) >= 1000 {
			clear(geocoder.cache)
		}
	}
	geocoder.cache[key] = cacheEntry{coordinates: coordinates, expiresAt: time.Now().Add(24 * time.Hour)}
	geocoder.mu.Unlock()
	return coordinates, nil
}
