package routes

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"reflect"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestOverpassIncompleteResponsesFailOverWithoutCaching(t *testing.T) {
	for _, body := range []string{
		`{"remark":"runtime error: Query timed out","elements":[]}`,
		`{"remark":"runtime error: Query timed out","elements":[{"lat":43.255,"lon":-79.87,"tags":{"amenity":"cafe","name":"Partial"}}]}`,
		`{}`,
	} {
		t.Run(body, func(t *testing.T) {
			broken := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				_, _ = io.WriteString(w, body)
			}))
			defer broken.Close()
			calls := 0
			healthy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				calls++
				_, _ = io.WriteString(w, `{"elements":[{"lat":43.255,"lon":-79.87,"tags":{"amenity":"cafe","name":"Recovered café"}}]}`)
			}))
			defer healthy.Close()
			finder := NewAmenityFinder(broken.URL+","+healthy.URL, http.DefaultClient)
			route := []Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.87}}
			for range 2 {
				result, err := finder.Find(context.Background(), route, AmenityScopeCafe)
				if err != nil || len(result.Amenities) != 1 || result.Amenities[0].Name != "Recovered café" {
					t.Fatalf("result=%+v err=%v", result, err)
				}
			}
			if calls != 1 {
				t.Fatalf("healthy calls=%d, want only the complete result cached", calls)
			}
		})
	}
}

func TestSelectedPlaceFailuresAreErrorsAndCanRecover(t *testing.T) {
	for _, scope := range []AmenityScope{AmenityScopeCafe, AmenityScopeFood, AmenityScopePlaces} {
		t.Run(string(scope), func(t *testing.T) {
			var failed atomic.Bool
			failed.Store(true)
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				if failed.Load() {
					w.WriteHeader(http.StatusServiceUnavailable)
					return
				}
				_, _ = io.WriteString(w, `{"elements":[]}`)
			}))
			defer server.Close()
			finder := NewAmenityFinder(server.URL, server.Client())
			route := []Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.87}}
			if _, err := finder.Find(context.Background(), route, scope); !errors.Is(err, ErrUnavailable) {
				t.Fatalf("error=%v, want provider failure surfaced to the handler", err)
			}
			failed.Store(false)
			result, err := finder.Find(context.Background(), route, scope)
			if err != nil || result.Amenities == nil || result.PlacesUnavailable {
				t.Fatalf("successful empty search=%+v err=%v", result, err)
			}
		})
	}
}

func TestOverpassQueryFinishesBeforeClientDeadline(t *testing.T) {
	if time.Duration(overpassQueryTimeout)*time.Second >= overpassTryTimeout {
		t.Fatal("provider execution budget must leave time to receive its response")
	}
	query := overpassQuery([]Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.87}}, overpassCafe)
	if !strings.Contains(query, "[timeout:8]") {
		t.Fatalf("query does not use the bounded execution budget: %s", query)
	}
}

func TestMapboxSearchErrorsDoNotExposeToken(t *testing.T) {
	client := &http.Client{Transport: roundTripFunc(func(_ *http.Request) (*http.Response, error) {
		return nil, errors.New("connection refused")
	})}
	finder := NewAmenityFinder("", client).WithMapbox("https://example.invalid", "test-token")
	_, err := finder.Find(context.Background(), []Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.87}}, AmenityScopeCafe)
	if !errors.Is(err, ErrUnavailable) || !strings.Contains(err.Error(), "connection refused") {
		t.Fatalf("missing provider failure: %v", err)
	}
	if strings.Contains(err.Error(), "test-token") || strings.Contains(err.Error(), "access_token") {
		t.Fatalf("provider error exposes request URL: %v", err)
	}
}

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

	result, err := finder.Find(context.Background(), route, AmenityScopeAll)
	if err != nil {
		t.Fatalf("Find() error = %v", err)
	}
	stops := result.Amenities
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
	if _, err := finder.Find(context.Background(), []Point{{Latitude: 1, Longitude: 1}}, AmenityScopeAll); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("single point error = %v", err)
	}
	if _, err := finder.Find(context.Background(), []Point{{Latitude: 1, Longitude: 1}, {Latitude: 1.01, Longitude: 1}}, AmenityScopeAll); !errors.Is(err, ErrUnavailable) {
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
		result, err := finder.Find(context.Background(), route, AmenityScopeAll)
		stops := result.Amenities
		if err != nil || len(stops) != 1 {
			t.Fatalf("attempt %d: stops = %+v, err = %v", attempt, stops, err)
		}
	}
	if calls != 1 {
		t.Fatalf("healthy endpoint calls = %d, want 1 (second search served from cache)", calls)
	}
}

func TestAmenityFinderUsesMapboxForPlacesAndFlagsMissingWater(t *testing.T) {
	busy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		http.Error(w, "at capacity", http.StatusGatewayTimeout)
	}))
	defer busy.Close()
	categories := make(chan string, 16)
	mapbox := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		category := strings.TrimPrefix(r.URL.Path, "/category/")
		categories <- category
		if r.URL.Query().Get("sar_type") != "isochrone" || r.URL.Query().Get("route_geometry") != "polyline6" || r.URL.Query().Get("access_token") != "pk.test" {
			http.Error(w, "bad query", http.StatusBadRequest)
			return
		}
		if category != "cafe" {
			_, _ = w.Write([]byte(`{"features":[]}`))
			return
		}
		_, _ = w.Write([]byte(`{"features":[
			{"geometry":{"coordinates":[-79.8700,43.2550]},"properties":{"name":"Corner Coffee","full_address":"12 Main St","metadata":{"open_hours":{"periods":[{"open":{"day":1,"time":"0800"},"close":{"day":1,"time":"1600"}}]}}}},
			{"geometry":{"coordinates":[-79.8000,43.2550]},"properties":{"name":"Too Far"}}
		]}`))
	}))
	defer mapbox.Close()
	finder := NewAmenityFinder(busy.URL, http.DefaultClient).WithMapbox(mapbox.URL, "pk.test")
	route := []Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.87}}

	result, err := finder.Find(context.Background(), route, AmenityScopeAll)
	if err != nil {
		t.Fatalf("Find() error = %v", err)
	}
	if !result.WaterUnavailable || result.PlacesUnavailable {
		t.Fatalf("flags = water %v places %v, want only water unavailable", result.WaterUnavailable, result.PlacesUnavailable)
	}
	if len(result.Amenities) != 1 || result.Amenities[0].Name != "Corner Coffee" || result.Amenities[0].Kind != "cafe" {
		t.Fatalf("amenities = %+v, want the nearby café only", result.Amenities)
	}
	if place := result.Amenities[0]; place.Address != "12 Main St" || !reflect.DeepEqual(place.OpeningHours, []string{"Mon 08:00–16:00"}) {
		t.Fatalf("place metadata lost: %+v", place)
	}
	close(categories)
	seen := map[string]bool{}
	for category := range categories {
		seen[category] = true
	}
	for category := range mapboxCategories {
		if !seen[category] {
			t.Fatalf("category %s was not searched (saw %v)", category, seen)
		}
	}
}

func TestAmenityFinderFailsOnlyWhenEverySourceFails(t *testing.T) {
	down := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		http.Error(w, "down", http.StatusServiceUnavailable)
	}))
	defer down.Close()
	finder := NewAmenityFinder(down.URL, http.DefaultClient).WithMapbox(down.URL, "pk.test")
	route := []Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.87}}
	if _, err := finder.Find(context.Background(), route, AmenityScopeAll); !errors.Is(err, ErrUnavailable) {
		t.Fatalf("Find() error = %v, want ErrUnavailable", err)
	}
}

func TestRouteChunksCoverTheWholeRoute(t *testing.T) {
	points := make([]Point, 101)
	for index := range points {
		points[index] = Point{Latitude: 43 + float64(index)*0.009, Longitude: -79} // ~1 km apart
	}
	chunks := routeChunks(points, 25000)
	if len(chunks) != 4 {
		t.Fatalf("chunks = %d, want 4 for ~100 km in 25 km pieces", len(chunks))
	}
	for index := 1; index < len(chunks); index++ {
		if chunks[index][0] != chunks[index-1][len(chunks[index-1])-1] {
			t.Fatalf("chunk %d doesn't start where chunk %d ends", index, index-1)
		}
	}
	if last := chunks[len(chunks)-1]; last[len(last)-1] != points[100] {
		t.Fatal("last chunk doesn't reach the end of the route")
	}
}

func TestEncodePolyline6MatchesReferenceEncoding(t *testing.T) {
	// Reference output from the same algorithm in the probe script used against Mapbox.
	got := encodePolyline6([]Point{{Latitude: 38.5, Longitude: -120.2}, {Latitude: 40.7, Longitude: -120.95}, {Latitude: 43.252, Longitude: -126.453}})
	if want := "_izlhA~rlgdF_{geC~ywl@_kwzCn`{nI"; got != want {
		t.Fatalf("encodePolyline6() = %q, want %q", got, want)
	}
}

func TestAmenityScopesQueryOnlyTheirSource(t *testing.T) {
	var overpassCalls, mapboxCalls atomic.Int32
	overpass := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		overpassCalls.Add(1)
		http.Error(w, "at capacity", http.StatusGatewayTimeout)
	}))
	defer overpass.Close()
	mapbox := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		mapboxCalls.Add(1)
		_, _ = w.Write([]byte(`{"features":[{"geometry":{"coordinates":[-79.87,43.255]},"properties":{"name":"Corner Coffee","full_address":"12 Main St","metadata":{"open_hours":{"periods":[{"open":{"day":1,"time":"0800"},"close":{"day":1,"time":"1600"}}]}}}}]}`))
	}))
	defer mapbox.Close()
	finder := NewAmenityFinder(overpass.URL, http.DefaultClient).WithMapbox(mapbox.URL, "pk.test")
	route := []Point{{Latitude: 43.25, Longitude: -79.87}, {Latitude: 43.26, Longitude: -79.87}}

	places, err := finder.Find(context.Background(), route, AmenityScopePlaces)
	if err != nil || overpassCalls.Load() != 0 || len(places.Amenities) == 0 || places.WaterUnavailable {
		t.Fatalf("places scope: %+v, err %v, overpass calls %d", places, err, overpassCalls.Load())
	}
	water, err := finder.Find(context.Background(), route, AmenityScopeWater)
	if err != nil || !water.WaterUnavailable || water.Amenities == nil || int(mapboxCalls.Load()) != len(mapboxCategories) {
		t.Fatalf("water scope: %+v, err %v, mapbox calls %d", water, err, mapboxCalls.Load())
	}
	if _, err := finder.Find(context.Background(), route, "nonsense"); !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("bad scope error = %v", err)
	}
}

func TestAmenityKindsAreWaterCafesAndFood(t *testing.T) {
	cases := map[string]map[string]string{
		"water": {"amenity": "drinking_water"},
		"cafe":  {"shop": "bakery"},
		"food":  {"amenity": "fast_food"},
		"":      {"shop": "convenience"},
	}
	for want, tags := range cases {
		if got := amenityKind(tags); got != want {
			t.Errorf("amenityKind(%v) = %q, want %q", tags, got, want)
		}
	}
	if amenityKind(map[string]string{"amenity": "fuel"}) != "" || amenityKind(map[string]string{"amenity": "restaurant"}) != "food" {
		t.Error("fuel should be dropped and restaurants counted as food")
	}
}

func TestSelectedStopQueriesExcludeUnrequestedKinds(t *testing.T) {
	points := []Point{{Latitude: 60, Longitude: 24}, {Latitude: 60.01, Longitude: 24.01}}
	for _, tc := range []struct {
		kind         overpassKinds
		want, absent string
	}{
		{overpassCafe, `"cafe"`, `"restaurant"`},
		{overpassFood, `"restaurant"`, `"cafe"`},
	} {
		query := overpassQuery(points, tc.kind)
		if !strings.Contains(query, tc.want) || strings.Contains(query, tc.absent) || strings.Contains(query, "drinking_water") {
			t.Fatalf("selected stop query includes the wrong categories: %s", query)
		}
	}
}

func TestMapboxOpeningHours(t *testing.T) {
	var periods []mapboxOpeningPeriod
	err := json.Unmarshal([]byte(`[
  {"open":{"day":0,"time":"0530"},"close":{"day":0,"time":"2030"}},
  {"open":{"day":6,"time":"2200"},"close":{"day":0,"time":"0200"}},
  {"open":{"day":1,"time":"0900"},"close":{"day":1,"time":"2400"}},
  {"open":{"day":2,"time":"0900"}},
  {"open":{"day":7,"time":"0900"},"close":{"day":7,"time":"1700"}},
  {"open":{"day":3,"time":"0960"},"close":{"day":3,"time":"1700"}},
  {"open":{"time":"0900"},"close":{"day":3,"time":"1700"}}
 ]`), &periods)
	if err != nil {
		t.Fatal(err)
	}
	got := mapboxOpeningHours(periods)
	want := []string{"Sun 05:30–20:30", "Sat 22:00–Sun 02:00", "Mon 09:00–24:00"}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("hours = %v, want %v", got, want)
	}
	if got := osmOpeningHours("  "); got != nil {
		t.Fatalf("missing hours = %v", got)
	}
	if got := osmOpeningHours("24/7"); !reflect.DeepEqual(got, []string{"Open 24 hours every day"}) {
		t.Fatalf("24/7 = %v", got)
	}
	if got := osmOpeningHours("Mo-Fr 09:00-17:00; PH off"); !reflect.DeepEqual(got, []string{"Mo-Fr 09:00-17:00; PH off"}) {
		t.Fatalf("OSM hours changed: %v", got)
	}
}

func TestPlacesUseThreeKilometerCorridorWithBothProviders(t *testing.T) {
	route := []Point{{Latitude: 0, Longitude: 0}, {Latitude: .1, Longitude: 0}}
	t.Run("overpass", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if err := r.ParseForm(); err != nil {
				t.Error(err)
			}
			query := r.Form.Get("data")
			if !strings.Contains(query, `["amenity"="cafe"](around:3000,`) || !strings.Contains(query, `["amenity"="drinking_water"](around:150,`) {
				t.Errorf("unexpected search radii: %s", query)
			}
			_, _ = w.Write([]byte(`{"elements":[{"type":"node","id":1,"lat":0.05,"lon":0.0225,"tags":{"amenity":"cafe","name":"Within 3 km"}},{"type":"node","id":2,"lat":0.05,"lon":0.0288,"tags":{"amenity":"cafe","name":"Outside 3 km"}},{"type":"node","id":3,"lat":0.05,"lon":0.0225,"tags":{"amenity":"drinking_water"}}]}`))
		}))
		defer server.Close()
		result, err := NewAmenityFinder(server.URL, server.Client()).Find(context.Background(), route, AmenityScopeAll)
		if err != nil || len(result.Amenities) != 1 || result.Amenities[0].Name != "Within 3 km" {
			t.Fatalf("result=%+v err=%v", result, err)
		}
		if result.Amenities[0].OffRouteM < 2490 || result.Amenities[0].OffRouteM > 2510 {
			t.Fatalf("wrong off-route distance: %+v", result.Amenities[0])
		}
	})
	t.Run("mapbox", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Query().Get("time_deviation") != "15" {
				t.Errorf("provider detour window was not expanded")
			}
			if !strings.HasSuffix(r.URL.Path, "/cafe") {
				_, _ = w.Write([]byte(`{"features":[]}`))
				return
			}
			_, _ = w.Write([]byte(`{"features":[{"geometry":{"coordinates":[0.0225,0.05]},"properties":{"name":"Within 3 km"}},{"geometry":{"coordinates":[0.0288,0.05]},"properties":{"name":"Outside 3 km"}}]}`))
		}))
		defer server.Close()
		result, err := NewAmenityFinder("", server.Client()).WithMapbox(server.URL, "pk.test").Find(context.Background(), route, AmenityScopeCafe)
		if err != nil || len(result.Amenities) != 1 || result.Amenities[0].Name != "Within 3 km" {
			t.Fatalf("result=%+v err=%v", result, err)
		}
	})
}

func TestOSMPlaceAddress(t *testing.T) {
	if got := osmAddress(map[string]string{"addr:full": " 12 Main St, Hamilton "}); got != "12 Main St, Hamilton" {
		t.Fatal(got)
	}
	if got := osmAddress(map[string]string{"addr:housenumber": "12", "addr:street": "Main St", "addr:city": "Hamilton"}); got != "12 Main St, Hamilton" {
		t.Fatal(got)
	}
	if got := osmAddress(nil); got != "" {
		t.Fatal(got)
	}
}
