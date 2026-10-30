package geocoding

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

type Place struct {
	ID        string  `json:"id"`
	Label     string  `json:"label"`
	Longitude float64 `json:"longitude"`
	Latitude  float64 `json:"latitude"`
}
type placeCacheEntry struct {
	places  []Place
	expires time.Time
}

// Photon resolves user-submitted POI queries. Its configurable demo endpoint is
// suitable for light experimentation, not a guaranteed production dependency.
type Photon struct {
	endpoint string
	client   *http.Client
	mu       sync.Mutex
	cache    map[string]placeCacheEntry
	next     time.Time
}

func NewPhoton(endpoint string, client *http.Client) *Photon {
	if strings.TrimSpace(endpoint) == "" {
		return nil
	}
	if client == nil {
		client = &http.Client{Timeout: 5 * time.Second}
	}
	bounded := *client
	if bounded.Timeout <= 0 || bounded.Timeout > 5*time.Second {
		bounded.Timeout = 5 * time.Second
	}
	bounded.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	return &Photon{endpoint: endpoint, client: &bounded, cache: map[string]placeCacheEntry{}}
}
func (p *Photon) Search(ctx context.Context, query string, longitude, latitude float64) ([]Place, error) {
	query = strings.Join(strings.Fields(query), " ")
	if query == "" || len(query) > 150 || math.IsNaN(longitude) || math.IsNaN(latitude) || math.Abs(longitude) > 180 || math.Abs(latitude) > 90 {
		return nil, ErrNotFound
	}
	key := fmt.Sprintf("%s:%.2f:%.2f", strings.ToLower(query), longitude, latitude)
	p.mu.Lock()
	if cached, ok := p.cache[key]; ok && time.Now().Before(cached.expires) {
		p.mu.Unlock()
		return cached.places, nil
	}
	// Protect the shared upstream even if callers bypass the HTTP handler.
	if time.Now().Before(p.next) {
		p.mu.Unlock()
		return nil, ErrUnavailable
	}
	p.next = time.Now().Add(time.Second)
	p.mu.Unlock()
	parsed, err := url.Parse(p.endpoint)
	if err != nil {
		return nil, ErrUnavailable
	}
	params := parsed.Query()
	params.Set("q", query)
	params.Set("limit", "5")
	params.Set("lon", strconv.FormatFloat(longitude, 'f', 5, 64))
	params.Set("lat", strconv.FormatFloat(latitude, 'f', 5, 64))
	parsed.RawQuery = params.Encode()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, parsed.String(), nil)
	if err != nil {
		return nil, ErrUnavailable
	}
	req.Header.Set("User-Agent", "Retki/0.1 (https://github.com/munyac98/retki-go)")
	response, err := p.client.Do(req)
	if err != nil {
		return nil, ErrUnavailable
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return nil, ErrUnavailable
	}
	raw, err := io.ReadAll(io.LimitReader(response.Body, 128<<10+1))
	if err != nil || len(raw) > 128<<10 {
		return nil, ErrUnavailable
	}
	var payload struct {
		Features []struct {
			Geometry struct {
				Type        string    `json:"type"`
				Coordinates []float64 `json:"coordinates"`
			} `json:"geometry"`
			Properties struct {
				Name    string `json:"name"`
				Street  string `json:"street"`
				Number  string `json:"housenumber"`
				City    string `json:"city"`
				State   string `json:"state"`
				Country string `json:"country"`
				ID      int64  `json:"osm_id"`
				Type    string `json:"osm_type"`
			} `json:"properties"`
		} `json:"features"`
	}
	if json.Unmarshal(raw, &payload) != nil {
		return nil, ErrUnavailable
	}
	places := make([]Place, 0, 5)
	seen := map[string]bool{}
	for _, feature := range payload.Features {
		c := feature.Geometry.Coordinates
		if feature.Geometry.Type != "Point" || len(c) != 2 || !finite(c[0]) || !finite(c[1]) || math.Abs(c[0]) > 180 || math.Abs(c[1]) > 90 {
			continue
		}
		info := feature.Properties
		parts := []string{}
		for _, part := range []string{info.Name, strings.TrimSpace(info.Number + " " + info.Street), info.City, info.State, info.Country} {
			if part != "" {
				parts = append(parts, part)
			}
		}
		label := strings.Join(parts, ", ")
		if label == "" || len(label) > 500 {
			continue
		}
		id := fmt.Sprintf("%s%d", info.Type, info.ID)
		if seen[id] {
			continue
		}
		seen[id] = true
		places = append(places, Place{ID: id, Label: label, Longitude: c[0], Latitude: c[1]})
		if len(places) == 5 {
			break
		}
	}
	p.mu.Lock()
	defer p.mu.Unlock()
	if len(p.cache) >= 256 {
		clear(p.cache)
	}
	p.cache[key] = placeCacheEntry{places: places, expires: time.Now().Add(24 * time.Hour)}
	return places, nil
}
func finite(n float64) bool { return !math.IsNaN(n) && !math.IsInf(n, 0) }
