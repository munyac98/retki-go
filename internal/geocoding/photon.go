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
	"unicode"
)

type Place struct {
	Category  string  `json:"category,omitempty"`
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
	return p.search(ctx, query, longitude, latitude, "")
}
func (p *Photon) SearchCafes(ctx context.Context, query string, longitude, latitude float64) ([]Place, error) {
	return p.search(ctx, query, longitude, latitude, "cafe")
}
func (p *Photon) Cafes(ctx context.Context, longitude, latitude float64) ([]Place, error) {
	return p.search(ctx, "", longitude, latitude, "cafe")
}
func (p *Photon) search(ctx context.Context, query string, longitude, latitude float64, category string) ([]Place, error) {
	query = strings.Join(strings.Fields(query), " ")
	if (query == "" && category != "cafe") || len(query) > 150 || math.IsNaN(longitude) || math.IsNaN(latitude) || math.Abs(longitude) > 180 || math.Abs(latitude) > 90 {
		return nil, ErrNotFound
	}
	key := fmt.Sprintf("%s:%s:%.3f:%.3f", category, strings.ToLower(query), longitude, latitude)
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
	if category == "cafe" {
		params.Set("include", "osm.amenity.cafe")
		params.Set("osm_tag", "amenity:cafe")
		if query != "" {
			params.Set("q", query)
		}
		params.Set("location_bias_scale", "0")
		lonRadius := min(180., .045/max(.01, math.Cos(latitude*math.Pi/180)))
		if query == "" {
			params.Set("bbox", fmt.Sprintf("%f,%f,%f,%f", max(-180., longitude-lonRadius), max(-90., latitude-.045), min(180., longitude+lonRadius), min(90., latitude+.045)))
		}
	} else {
		params.Set("q", query)
	}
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
				Key     string `json:"osm_key"`
				Value   string `json:"osm_value"`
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
		if category == "cafe" && (info.Key != "amenity" || info.Value != "cafe" || (query == "" && placeDistance(longitude, latitude, c[0], c[1]) > 5000)) {
			continue
		}
		if category == "cafe" && query != "" && !matchesCafeName(query, info.Name, info.City, info.State, info.Country) {
			continue
		}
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
		place := Place{ID: id, Label: label, Longitude: c[0], Latitude: c[1]}
		if info.Key == "amenity" && info.Value == "cafe" {
			place.Category = "cafe"
		}
		places = append(places, place)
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

func placeDistance(lon, lat, otherLon, otherLat float64) float64 {
	radians := math.Pi / 180
	dlat := (otherLat - lat) * radians
	dlon := (otherLon - lon) * radians
	a := math.Sin(dlat/2)*math.Sin(dlat/2) + math.Cos(lat*radians)*math.Cos(otherLat*radians)*math.Sin(dlon/2)*math.Sin(dlon/2)
	return 6371000 * 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
}

// Photon can return unrelated businesses for a named café query. Match its
// distinctive name words as well as verifying the café tag. Locality words
// are removed only when they match this result, so a Toronto business cannot
// satisfy a request explicitly naming Cambridge.
func matchesCafeName(query, name string, locality ...string) bool {
	words := func(value string) []string {
		return strings.FieldsFunc(strings.ToLower(value), func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsNumber(r) })
	}
	ignored := map[string]bool{"cafe": true, "café": true, "coffee": true, "shop": true, "the": true, "and": true, "in": true, "at": true, "a": true, "on": true, "ontario": true, "canada": true}
	for _, part := range locality {
		for _, word := range words(part) {
			ignored[word] = true
		}
	}
	names := map[string]bool{}
	for _, word := range words(name) {
		names[word] = true
	}
	for _, word := range words(query) {
		if !ignored[word] && !names[word] {
			return false
		}
	}
	return strings.TrimSpace(name) != ""
}
