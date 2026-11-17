package routes

import (
	"context"
	"encoding/json"
	"errors"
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

// Amenity is a place to refill or eat near a route.
type Amenity struct {
	Source         string   `json:"source,omitempty"`
	Kind           string   `json:"kind"` // water, cafe or food
	Name           string   `json:"name,omitempty"`
	Address        string   `json:"address,omitempty"`
	OpeningHours   []string `json:"openingHours,omitempty"`
	Latitude       float64  `json:"latitude"`
	Longitude      float64  `json:"longitude"`
	DistanceAlongM int      `json:"distanceAlongMeters"`
	OffRouteM      int      `json:"offRouteMeters"`
}

// AmenityResult lists stops along a route. A source that couldn't be reached
// is flagged rather than failing the whole search.
type AmenityResult struct {
	Amenities         []Amenity `json:"amenities"`
	WaterUnavailable  bool      `json:"waterUnavailable,omitempty"`
	PlacesUnavailable bool      `json:"placesUnavailable,omitempty"`
}

const (
	amenitySearchRadiusM = 150
	amenityQueryPoints   = 150
	amenityMatchPoints   = 2000
	maxAmenities         = 300
	// Broaden provider searches, then enforce this distance from the actual route.
	placeMaxOffRouteM         = 3000
	placeTimeDeviationMinutes = "15"

	amenityCacheTTL     = 15 * time.Minute
	amenityCacheEntries = 200
	// Public Overpass instances are often busy. Each gets a bounded try, and
	// water lookups get an overall budget so they never hold up café results.
	overpassTryTimeout   = 12 * time.Second
	overpassQueryTimeout = 8
	waterBudget          = 10 * time.Second

	mapboxChunkMeters   = 25000
	mapboxChunkPoints   = 60
	mapboxParallelCalls = 6
)

// mapboxCategories maps Mapbox Search categories to stop kinds. Mapbox has
// no drinking-water category, so water always comes from OpenStreetMap.
var mapboxCategories = map[string]string{
	"cafe":       "cafe",
	"bakery":     "cafe",
	"restaurant": "food",
	"fast_food":  "food",
}

// AmenityFinder looks up water, cafés and food along a route. Cafés and
// food come from Mapbox Search when a token is configured (fast and
// reliable); water, and everything when Mapbox isn't configured, comes from
// OpenStreetMap through Overpass. Requests run server-side so riders' IPs
// aren't shared.
type AmenityFinder struct {
	endpoints []string
	client    *http.Client

	mapboxEndpoint string
	mapboxToken    string

	mu    sync.Mutex
	cache map[string]amenityCacheEntry
}

type amenityCacheEntry struct {
	result  AmenityResult
	expires time.Time
}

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

// WithMapbox uses Mapbox Search Box category search for cafés and food.
func (finder *AmenityFinder) WithMapbox(endpoint, token string) *AmenityFinder {
	finder.mapboxEndpoint = strings.TrimRight(endpoint, "/")
	finder.mapboxToken = token
	return finder
}

// amenityCandidate is a place before it is measured against the route.
type amenityCandidate struct {
	kind, name, source  string
	address             string
	openingHours        []string
	latitude, longitude float64
	maxOffRouteM        float64
}

// AmenityScope limits a search to one source, so a client can show fast
// results first and fill in slower ones.
type AmenityScope string

const (
	AmenityScopeAll    AmenityScope = ""
	AmenityScopeWater  AmenityScope = "water"
	AmenityScopePlaces AmenityScope = "places"
	AmenityScopeCafe   AmenityScope = "cafe"
	AmenityScopeFood   AmenityScope = "food"
)

// Find returns stops near the route, ordered by how far along the route they are.
func (finder *AmenityFinder) Find(ctx context.Context, points []Point, scope AmenityScope) (AmenityResult, error) {
	if scope != AmenityScopeAll && scope != AmenityScopeWater && scope != AmenityScopePlaces && scope != AmenityScopeCafe && scope != AmenityScopeFood {
		return AmenityResult{}, ErrInvalidInput
	}
	if len(points) < 2 || len(points) > 50000 {
		return AmenityResult{}, ErrInvalidInput
	}
	for _, point := range points {
		if !validPoint(point) {
			return AmenityResult{}, ErrInvalidInput
		}
	}
	key := string(scope) + ":" + geometryHash(points)
	if cached, ok := finder.cached(key); ok {
		return cached, nil
	}

	var result AmenityResult
	var candidates []amenityCandidate
	switch {
	case scope == AmenityScopeWater:
		waterCtx, cancel := context.WithTimeout(ctx, waterBudget)
		found, err := finder.overpass(waterCtx, points, overpassWater)
		cancel()
		if err != nil {
			return AmenityResult{Amenities: []Amenity{}, WaterUnavailable: true}, nil
		}
		candidates = found
	case scope == AmenityScopeCafe || scope == AmenityScopeFood:
		var found []amenityCandidate
		var err error
		if finder.mapboxToken != "" {
			found, err = finder.mapboxPlaces(ctx, points, string(scope))
		} else {
			kind := overpassCafe
			if scope == AmenityScopeFood {
				kind = overpassFood
			}
			found, err = finder.overpass(ctx, points, kind)
		}
		if err != nil {
			return AmenityResult{}, err
		}
		candidates = found
	case scope == AmenityScopePlaces:
		found, err := finder.places(ctx, points)
		if err != nil {
			return AmenityResult{}, err
		}
		candidates = found
	case finder.mapboxToken == "":
		found, err := finder.overpass(ctx, points, overpassAll)
		if err != nil {
			return AmenityResult{}, err
		}
		candidates = found
	default:
		var (
			wait                sync.WaitGroup
			water, places       []amenityCandidate
			waterErr, placesErr error
		)
		wait.Add(2)
		go func() {
			defer wait.Done()
			waterCtx, cancel := context.WithTimeout(ctx, waterBudget)
			defer cancel()
			water, waterErr = finder.overpass(waterCtx, points, overpassWater)
		}()
		go func() {
			defer wait.Done()
			places, placesErr = finder.mapboxPlaces(ctx, points)
		}()
		wait.Wait()
		if waterErr != nil && placesErr != nil {
			return AmenityResult{}, errors.Join(waterErr, placesErr)
		}
		result.WaterUnavailable = waterErr != nil
		result.PlacesUnavailable = placesErr != nil
		candidates = append(water, places...)
	}

	match := resample(points, amenityMatchPoints)
	along := cumulativeDistances(match)
	result.Amenities = make([]Amenity, 0, len(candidates))
	for _, candidate := range candidates {
		distance, offRoute := projectOntoRoute(match, along, Point{Latitude: candidate.latitude, Longitude: candidate.longitude})
		if offRoute > candidate.maxOffRouteM {
			continue
		}
		result.Amenities = append(result.Amenities, Amenity{
			Kind: candidate.kind, Name: candidate.name, Source: candidate.source,
			Address: candidate.address, OpeningHours: candidate.openingHours,
			Latitude: candidate.latitude, Longitude: candidate.longitude,
			DistanceAlongM: int(math.Round(distance)), OffRouteM: int(math.Round(offRoute)),
		})
	}
	sort.SliceStable(result.Amenities, func(i, j int) bool {
		return result.Amenities[i].DistanceAlongM < result.Amenities[j].DistanceAlongM
	})
	result.Amenities = dedupeAmenities(result.Amenities)
	if len(result.Amenities) > maxAmenities {
		result.Amenities = result.Amenities[:maxAmenities]
	}
	// Partial results aren't cached, so trying again can fill the gap.
	if !result.WaterUnavailable && !result.PlacesUnavailable {
		finder.store(key, result)
	}
	return result, nil
}

type overpassResponse struct {
	Remark   string `json:"remark"`
	Elements []struct {
		Type   string                      `json:"type"`
		ID     int64                       `json:"id"`
		Lat    float64                     `json:"lat"`
		Lon    float64                     `json:"lon"`
		Center *struct{ Lat, Lon float64 } `json:"center"`
		Tags   map[string]string           `json:"tags"`
	} `json:"elements"`
}

// places finds cafés and food: Mapbox when configured, otherwise OpenStreetMap.
func (finder *AmenityFinder) places(ctx context.Context, points []Point) ([]amenityCandidate, error) {
	if finder.mapboxToken != "" {
		return finder.mapboxPlaces(ctx, points)
	}
	return finder.overpass(ctx, points, overpassPlaces)
}

type overpassKinds int

const (
	overpassAll overpassKinds = iota
	overpassWater
	overpassPlaces
	overpassCafe
	overpassFood
)

// overpass queries OpenStreetMap, trying each endpoint in turn.
func (finder *AmenityFinder) overpass(ctx context.Context, points []Point, kinds overpassKinds) ([]amenityCandidate, error) {
	if len(finder.endpoints) == 0 {
		return nil, fmt.Errorf("%w: no Overpass endpoint configured", ErrUnavailable)
	}
	query := overpassQuery(resample(points, amenityQueryPoints), kinds)
	var decoded overpassResponse
	err := ErrUnavailable
	for _, endpoint := range finder.endpoints {
		if decoded, err = finder.overpassTry(ctx, endpoint, query); err == nil || ctx.Err() != nil {
			break
		}
	}
	if err != nil {
		return nil, err
	}
	candidates := make([]amenityCandidate, 0, len(decoded.Elements))
	for _, element := range decoded.Elements {
		kind := amenityKind(element.Tags)
		if kind == "" || (kinds == overpassWater && kind != "water") || (kinds == overpassPlaces && kind == "water") {
			continue
		}
		latitude, longitude := element.Lat, element.Lon
		if element.Center != nil {
			latitude, longitude = element.Center.Lat, element.Center.Lon
		}
		radius := float64(placeMaxOffRouteM)
		if kind == "water" {
			radius = amenitySearchRadiusM + 50
		}
		candidates = append(candidates, amenityCandidate{
			kind: kind, name: strings.TrimSpace(element.Tags["name"]), source: "osm",
			address:      osmAddress(element.Tags),
			openingHours: osmOpeningHours(element.Tags["opening_hours"]),
			latitude:     latitude, longitude: longitude, maxOffRouteM: radius,
		})
	}
	return candidates, nil
}

func (finder *AmenityFinder) overpassTry(ctx context.Context, endpoint, query string) (overpassResponse, error) {
	ctx, cancel := context.WithTimeout(ctx, overpassTryTimeout)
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
		return overpassResponse{}, fmt.Errorf("%w: overpass: %v", ErrUnavailable, err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return overpassResponse{}, fmt.Errorf("%w: overpass status %d", ErrUnavailable, response.StatusCode)
	}
	var decoded overpassResponse
	if err := json.NewDecoder(io.LimitReader(response.Body, 8<<20)).Decode(&decoded); err != nil {
		return overpassResponse{}, fmt.Errorf("%w: overpass: %v", ErrUnavailable, err)
	}
	if decoded.Remark != "" || decoded.Elements == nil {
		return overpassResponse{}, fmt.Errorf("%w: overpass returned incomplete results", ErrUnavailable)
	}
	return decoded, nil
}

func osmAddress(tags map[string]string) string {
	if full := strings.TrimSpace(tags["addr:full"]); full != "" {
		return full
	}
	parts := []string{}
	for _, part := range []string{strings.TrimSpace(tags["addr:housenumber"] + " " + tags["addr:street"]), strings.TrimSpace(tags["addr:city"])} {
		if part != "" {
			parts = append(parts, part)
		}
	}
	return strings.Join(parts, ", ")
}

// Keep provider hours as display text. Evaluating "open now" also requires the
// business's time zone and holiday exceptions, which these results don't supply.
func osmOpeningHours(value string) []string {
	value = strings.TrimSpace(value)
	if value == "" {
		return nil
	}
	if value == "24/7" {
		return []string{"Open 24 hours every day"}
	}
	return []string{value}
}

type mapboxOpeningTime struct {
	Day  *int   `json:"day"`
	Time string `json:"time"`
}
type mapboxOpeningPeriod struct {
	Open  mapboxOpeningTime `json:"open"`
	Close mapboxOpeningTime `json:"close"`
}

func mapboxOpeningHours(periods []mapboxOpeningPeriod) []string {
	days := [...]string{"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"}
	valid := func(value mapboxOpeningTime) bool {
		if value.Day == nil || *value.Day < 0 || *value.Day > 6 || len(value.Time) != 4 {
			return false
		}
		for _, digit := range value.Time {
			if digit < '0' || digit > '9' {
				return false
			}
		}
		return value.Time <= "2400" && value.Time[2:] < "60" && (value.Time[:2] != "24" || value.Time[2:] == "00")
	}
	var hours []string
	for _, period := range periods {
		// Incomplete periods aren't evidence that a business is closed or open 24/7.
		if !valid(period.Open) || !valid(period.Close) {
			continue
		}
		start := days[*period.Open.Day] + " " + period.Open.Time[:2] + ":" + period.Open.Time[2:]
		end := period.Close.Time[:2] + ":" + period.Close.Time[2:]
		if *period.Open.Day != *period.Close.Day {
			end = days[*period.Close.Day] + " " + end
		}
		hours = append(hours, start+"–"+end)
	}
	return hours
}

type mapboxCategoryResponse struct {
	Features []struct {
		Geometry struct {
			Coordinates []float64 `json:"coordinates"`
		} `json:"geometry"`
		Properties struct {
			Name        string `json:"name"`
			FullAddress string `json:"full_address"`
			Metadata    struct {
				OpenHours struct {
					Periods []mapboxOpeningPeriod `json:"periods"`
				} `json:"open_hours"`
			} `json:"metadata"`
		} `json:"properties"`
	} `json:"features"`
}

// mapboxPlaces searches each category along the route, in chunks so long
// routes stay within Mapbox's route and result limits. It succeeds when any
// request does; a request that fails only leaves a gap.
func (finder *AmenityFinder) mapboxPlaces(ctx context.Context, points []Point, kinds ...string) ([]amenityCandidate, error) {
	type job struct {
		category, route string
	}
	var jobs []job
	for _, chunk := range routeChunks(points, mapboxChunkMeters) {
		route := encodePolyline6(resample(chunk, mapboxChunkPoints))
		for category, kind := range mapboxCategories {
			if len(kinds) > 0 && kind != kinds[0] {
				continue
			}
			jobs = append(jobs, job{category, route})
		}
	}
	var (
		mu         sync.Mutex
		wait       sync.WaitGroup
		candidates []amenityCandidate
		failures   []error
		slots      = make(chan struct{}, mapboxParallelCalls)
	)
	for _, current := range jobs {
		wait.Add(1)
		go func() {
			defer wait.Done()
			slots <- struct{}{}
			defer func() { <-slots }()
			found, err := finder.mapboxCategory(ctx, current.category, current.route)
			mu.Lock()
			defer mu.Unlock()
			if err != nil {
				failures = append(failures, err)
				return
			}
			candidates = append(candidates, found...)
		}()
	}
	wait.Wait()
	if len(failures) == len(jobs) {
		return nil, errors.Join(failures...)
	}
	return candidates, nil
}

func (finder *AmenityFinder) mapboxCategory(ctx context.Context, category, route string) ([]amenityCandidate, error) {
	query := url.Values{
		"access_token":   {finder.mapboxToken},
		"sar_type":       {"isochrone"},
		"route":          {route},
		"route_geometry": {"polyline6"},
		"time_deviation": {placeTimeDeviationMinutes},
		"limit":          {"25"},
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, finder.mapboxEndpoint+"/category/"+url.PathEscape(category)+"?"+query.Encode(), nil)
	if err != nil {
		return nil, err
	}
	request.Header.Set("Accept", "application/json")
	response, err := finder.client.Do(request)
	if err != nil {
		if requestError, ok := err.(*url.Error); ok {
			err = requestError.Err
		}
		return nil, fmt.Errorf("%w: mapbox search: %v", ErrUnavailable, err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%w: mapbox search status %d", ErrUnavailable, response.StatusCode)
	}
	var decoded mapboxCategoryResponse
	if err := json.NewDecoder(io.LimitReader(response.Body, 4<<20)).Decode(&decoded); err != nil {
		return nil, fmt.Errorf("%w: mapbox search: %v", ErrUnavailable, err)
	}
	candidates := make([]amenityCandidate, 0, len(decoded.Features))
	for _, feature := range decoded.Features {
		if len(feature.Geometry.Coordinates) < 2 {
			continue
		}
		candidates = append(candidates, amenityCandidate{
			kind: mapboxCategories[category], name: strings.TrimSpace(feature.Properties.Name), source: "mapbox",
			address:      strings.TrimSpace(feature.Properties.FullAddress),
			openingHours: mapboxOpeningHours(feature.Properties.Metadata.OpenHours.Periods),
			latitude:     feature.Geometry.Coordinates[1], longitude: feature.Geometry.Coordinates[0],
			maxOffRouteM: placeMaxOffRouteM,
		})
	}
	return candidates, nil
}

func (finder *AmenityFinder) cached(key string) (AmenityResult, bool) {
	finder.mu.Lock()
	defer finder.mu.Unlock()
	entry, ok := finder.cache[key]
	if !ok || time.Now().After(entry.expires) {
		return AmenityResult{}, false
	}
	return entry.result, true
}

func (finder *AmenityFinder) store(key string, result AmenityResult) {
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
	finder.cache[key] = amenityCacheEntry{result: result, expires: now.Add(amenityCacheTTL)}
}

func amenityKind(tags map[string]string) string {
	switch {
	case tags["amenity"] == "drinking_water", tags["amenity"] == "water_point", tags["drinking_water"] == "yes" && tags["amenity"] == "fountain":
		return "water"
	case tags["amenity"] == "cafe", tags["shop"] == "bakery":
		return "cafe"
	case tags["amenity"] == "restaurant", tags["amenity"] == "fast_food":
		return "food"
	}
	return ""
}

func overpassQuery(points []Point, kinds overpassKinds) string {
	var line strings.Builder
	for index, point := range points {
		if index > 0 {
			line.WriteByte(',')
		}
		fmt.Fprintf(&line, "%.5f,%.5f", point.Latitude, point.Longitude)
	}
	around := func(radius int) string { return fmt.Sprintf("(around:%d,%s)", radius, line.String()) }
	water := []string{`["amenity"="drinking_water"]`, `["amenity"="water_point"]`, `["amenity"="fountain"]["drinking_water"="yes"]`}
	places := []string{`["amenity"="cafe"]`, `["shop"="bakery"]`, `["amenity"="restaurant"]`, `["amenity"="fast_food"]`}
	var filters []string
	if kinds == overpassAll || kinds == overpassWater {
		filters = append(filters, water...)
	}
	if kinds != overpassWater {
		switch kinds {
		case overpassCafe:
			filters = append(filters, places[:2]...)
		case overpassFood:
			filters = append(filters, places[2:]...)
		default:
			filters = append(filters, places...)
		}
	}
	var query strings.Builder
	fmt.Fprintf(&query, "[out:json][timeout:%d];(", overpassQueryTimeout)
	for _, filter := range filters {
		radius := placeMaxOffRouteM
		for _, waterFilter := range water {
			if filter == waterFilter {
				radius = amenitySearchRadiusM
				break
			}
		}
		query.WriteString("nwr" + filter + around(radius) + ";")
	}
	query.WriteString(fmt.Sprintf(");out center %d;", maxAmenities*2))
	return query.String()
}

// routeChunks splits a route into consecutive pieces of at most maxMeters,
// sharing their boundary points so no stretch is skipped.
func routeChunks(points []Point, maxMeters float64) [][]Point {
	var chunks [][]Point
	start, length := 0, 0.0
	for index := 1; index < len(points); index++ {
		length += HaversineMeters(points[index-1], points[index])
		if length >= maxMeters {
			chunks = append(chunks, points[start:index+1])
			start, length = index, 0
		}
	}
	if start < len(points)-1 {
		chunks = append(chunks, points[start:])
	}
	return chunks
}

// encodePolyline6 encodes points with Google's polyline algorithm at 1e6 precision.
func encodePolyline6(points []Point) string {
	var out strings.Builder
	var previousLatitude, previousLongitude int64
	encode := func(value int64) {
		shifted := value << 1
		if value < 0 {
			shifted = ^shifted
		}
		for shifted >= 0x20 {
			out.WriteByte(byte((0x20 | (shifted & 0x1f)) + 63))
			shifted >>= 5
		}
		out.WriteByte(byte(shifted + 63))
	}
	for _, point := range points {
		latitude, longitude := int64(math.Round(point.Latitude*1e6)), int64(math.Round(point.Longitude*1e6))
		encode(latitude - previousLatitude)
		encode(longitude - previousLongitude)
		previousLatitude, previousLongitude = latitude, longitude
	}
	return out.String()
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
		bx, by := (b.Longitude-a.Longitude)*scale, b.Latitude-a.Latitude
		px, py := (p.Longitude-a.Longitude)*scale, p.Latitude-a.Latitude
		t := 0.0
		if length := bx*bx + by*by; length > 0 {
			t = math.Max(0, math.Min(1, (px*bx+py*by)/length))
		}
		closest := Point{Latitude: a.Latitude + t*by, Longitude: a.Longitude + t*bx/scale}
		if off := HaversineMeters(closest, p); off < bestOff {
			bestOff = off
			bestAlong = along[index-1] + t*(along[index]-along[index-1])
		}
	}
	return bestAlong, bestOff
}

// dedupeAmenities drops a stop already listed within 50 m with the same kind
// and name (OSM often maps a café as both a node and a building, and Mapbox
// can return a place from two overlapping chunks).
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
