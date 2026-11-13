package routes

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"sync"
	"time"
)

// Amenity is a place to refill or eat near a route, from OpenStreetMap.
type Amenity struct {
	Kind           string  `json:"kind"` // water, cafe or shop
	Name           string  `json:"name,omitempty"`
	Latitude       float64 `json:"latitude"`
	Longitude      float64 `json:"longitude"`
	DistanceAlongM int     `json:"distanceAlongMeters"`
	OffRouteM      int     `json:"offRouteMeters"`
}

const (
	amenitySearchRadiusM = 150
	amenityQueryPoints   = 150
	amenityMatchPoints   = 2000
	maxAmenities         = 300
)

// AmenityFinder looks up water, cafés and shops along a route through an
// Overpass API endpoint. Requests run server-side so riders' IPs aren't shared.
type AmenityFinder struct {
	endpoints []string
	client    *http.Client

	mu    sync.Mutex
	cache map[string]amenityCacheEntry
}

type amenityCacheEntry struct {
	amenities []Amenity
	expires   time.Time
}

const (
	amenityCacheTTL     = 15 * time.Minute
	amenityCacheEntries = 200
	// Each endpoint gets a bounded try so a busy public instance fails over.
	amenityTryTimeout = 12 * time.Second
)

// NewAmenityFinder accepts one Overpass endpoint or a comma-separated list,
// tried in order until one answers.
func NewAmenityFinder(endpoints string, client *http.Client) *AmenityFinder {
	finder := &AmenityFinder{client: client, cache: make(map[string]amenityCacheEntry)}
	for _, endpoint := range strings.Split(endpoints, ",") {
		if endpoint = strings.TrimSpace(endpoint); endpoint != "" {
			finder.endpoints = append(finder.endpoints, endpoint)
		}
	}
	return finder
}

type overpassResponse struct {
	Elements []struct {
		Type   string                      `json:"type"`
		ID     int64                       `json:"id"`
		Lat    float64                     `json:"lat"`
		Lon    float64                     `json:"lon"`
		Center *struct{ Lat, Lon float64 } `json:"center"`
		Tags   map[string]string           `json:"tags"`
	} `json:"elements"`
}

// Find returns amenities within a short distance of the route, ordered by how
// far along the route they are.
func (finder *AmenityFinder) Find(ctx context.Context, points []Point) ([]Amenity, error) {
	if len(points) < 2 || len(points) > 50000 {
		return nil, ErrInvalidInput
	}
	for _, point := range points {
		if !validPoint(point) {
			return nil, ErrInvalidInput
		}
	}
	key := geometryHash(points)
	if cached, ok := finder.cached(key); ok {
		return cached, nil
	}
	query := overpassQuery(resample(points, amenityQueryPoints))
	var decoded overpassResponse
	err := ErrUnavailable
	for _, endpoint := range finder.endpoints {
		if decoded, err = finder.query(ctx, endpoint, query); err == nil || ctx.Err() != nil {
			break
		}
	}
	if err != nil {
		return nil, err
	}

	match := resample(points, amenityMatchPoints)
	along := cumulativeDistances(match)
	result := make([]Amenity, 0, len(decoded.Elements))
	for _, element := range decoded.Elements {
		kind := amenityKind(element.Tags)
		if kind == "" {
			continue
		}
		latitude, longitude := element.Lat, element.Lon
		if element.Center != nil {
			latitude, longitude = element.Center.Lat, element.Center.Lon
		}
		distance, offRoute := projectOntoRoute(match, along, Point{Latitude: latitude, Longitude: longitude})
		if offRoute > amenitySearchRadiusM+50 {
			continue
		}
		result = append(result, Amenity{
			Kind: kind, Name: strings.TrimSpace(element.Tags["name"]),
			Latitude: latitude, Longitude: longitude,
			DistanceAlongM: int(math.Round(distance)), OffRouteM: int(math.Round(offRoute)),
		})
	}
	sort.SliceStable(result, func(i, j int) bool { return result[i].DistanceAlongM < result[j].DistanceAlongM })
	result = dedupeAmenities(result)
	if len(result) > maxAmenities {
		result = result[:maxAmenities]
	}
	finder.store(key, result)
	return result, nil
}

func (finder *AmenityFinder) query(ctx context.Context, endpoint, query string) (overpassResponse, error) {
	ctx, cancel := context.WithTimeout(ctx, amenityTryTimeout)
	defer cancel()
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, strings.NewReader(url.Values{"data": {query}}.Encode()))
	if err != nil {
		return overpassResponse{}, err
	}
	request.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	request.Header.Set("Accept", "application/json")
	request.Header.Set("User-Agent", "retki-route-builder/1.0")
	response, err := finder.client.Do(request)
	if err != nil {
		return overpassResponse{}, fmt.Errorf("%w: %v", ErrUnavailable, err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return overpassResponse{}, fmt.Errorf("%w: overpass status %d", ErrUnavailable, response.StatusCode)
	}
	var decoded overpassResponse
	if err := json.NewDecoder(io.LimitReader(response.Body, 8<<20)).Decode(&decoded); err != nil {
		return overpassResponse{}, fmt.Errorf("%w: %v", ErrUnavailable, err)
	}
	return decoded, nil
}

func (finder *AmenityFinder) cached(key string) ([]Amenity, bool) {
	finder.mu.Lock()
	defer finder.mu.Unlock()
	entry, ok := finder.cache[key]
	if !ok || time.Now().After(entry.expires) {
		return nil, false
	}
	return entry.amenities, true
}

func (finder *AmenityFinder) store(key string, amenities []Amenity) {
	finder.mu.Lock()
	defer finder.mu.Unlock()
	now := time.Now()
	if len(finder.cache) >= amenityCacheEntries {
		for existing, entry := range finder.cache {
			if now.After(entry.expires) || len(finder.cache) >= amenityCacheEntries {
				delete(finder.cache, existing)
			}
		}
	}
	finder.cache[key] = amenityCacheEntry{amenities: amenities, expires: now.Add(amenityCacheTTL)}
}

func amenityKind(tags map[string]string) string {
	switch {
	case tags["amenity"] == "drinking_water", tags["amenity"] == "water_point", tags["drinking_water"] == "yes" && tags["amenity"] == "fountain":
		return "water"
	case tags["amenity"] == "cafe", tags["shop"] == "bakery":
		return "cafe"
	case tags["shop"] == "convenience", tags["shop"] == "supermarket", tags["amenity"] == "fuel" && tags["shop"] != "no":
		return "shop"
	}
	return ""
}

func overpassQuery(points []Point) string {
	var line strings.Builder
	for index, point := range points {
		if index > 0 {
			line.WriteByte(',')
		}
		fmt.Fprintf(&line, "%.5f,%.5f", point.Latitude, point.Longitude)
	}
	around := fmt.Sprintf("(around:%d,%s)", amenitySearchRadiusM, line.String())
	filters := []string{
		`["amenity"="drinking_water"]`, `["amenity"="water_point"]`, `["amenity"="fountain"]["drinking_water"="yes"]`,
		`["amenity"="cafe"]`, `["shop"="bakery"]`, `["shop"="convenience"]`, `["shop"="supermarket"]`, `["amenity"="fuel"]`,
	}
	var query strings.Builder
	query.WriteString("[out:json][timeout:20];(")
	for _, filter := range filters {
		query.WriteString("nwr" + filter + around + ";")
	}
	query.WriteString(fmt.Sprintf(");out center %d;", maxAmenities*2))
	return query.String()
}

// resample keeps at most limit points spread evenly by distance, always
// including both ends.
func resample(points []Point, limit int) []Point {
	if len(points) <= limit {
		return points
	}
	along := cumulativeDistances(points)
	total := along[len(along)-1]
	result := make([]Point, 0, limit)
	next := 0
	for index := 0; index < limit; index++ {
		target := total * float64(index) / float64(limit-1)
		for next < len(points)-1 && along[next] < target {
			next++
		}
		result = append(result, points[next])
	}
	return result
}

func cumulativeDistances(points []Point) []float64 {
	along := make([]float64, len(points))
	for index := 1; index < len(points); index++ {
		along[index] = along[index-1] + HaversineMeters(points[index-1], points[index])
	}
	return along
}

// projectOntoRoute returns how far along the route the closest point to p is,
// and how far p is from the route, using a local flat projection per segment.
func projectOntoRoute(points []Point, along []float64, p Point) (float64, float64) {
	bestAlong, bestOff := 0.0, math.Inf(1)
	for index := 1; index < len(points); index++ {
		a, b := points[index-1], points[index]
		scale := math.Cos(a.Latitude * math.Pi / 180)
		ax, ay := 0.0, 0.0
		bx, by := (b.Longitude-a.Longitude)*scale, b.Latitude-a.Latitude
		px, py := (p.Longitude-a.Longitude)*scale, p.Latitude-a.Latitude
		t := 0.0
		if length := bx*bx + by*by; length > 0 {
			t = math.Max(0, math.Min(1, (px*bx+py*by)/length))
		}
		closest := Point{Latitude: a.Latitude + (ay + t*by), Longitude: a.Longitude + (ax+t*bx)/scale}
		if off := HaversineMeters(closest, p); off < bestOff {
			bestOff = off
			bestAlong = along[index-1] + t*(along[index]-along[index-1])
		}
	}
	return bestAlong, bestOff
}

// dedupeAmenities drops a stop already listed within 50 m with the same kind
// and name (OSM often maps a café as both a node and a building).
func dedupeAmenities(sorted []Amenity) []Amenity {
	result := sorted[:0]
	for _, amenity := range sorted {
		duplicate := false
		for index := len(result) - 1; index >= 0 && amenity.DistanceAlongM-result[index].DistanceAlongM <= 50; index-- {
			if result[index].Kind == amenity.Kind && result[index].Name == amenity.Name {
				duplicate = true
				break
			}
		}
		if !duplicate {
			result = append(result, amenity)
		}
	}
	return result
}
