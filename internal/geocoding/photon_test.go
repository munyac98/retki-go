package geocoding

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestPhotonSearchAndCache(t *testing.T) {
	calls := 0
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		if r.URL.Query().Get("q") != "Grain & Grit Hamilton" || r.URL.Query().Get("lon") != "-79.90000" || r.URL.Query().Get("limit") != "5" || r.Header.Get("User-Agent") == "" {
			t.Error("missing query, bias, limit or identity")
		}
		fmt.Fprint(w, `{"features":[{"geometry":{"type":"Point","coordinates":[-79.9,43.25]},"properties":{"osm_id":12,"osm_type":"N","name":"Grain & Grit","city":"Hamilton"}},{"geometry":{"type":"Point","coordinates":[999,43]},"properties":{"name":"Invalid"}}]}`)
	}))
	defer server.Close()
	p := NewPhoton(server.URL, server.Client())
	for i := 0; i < 2; i++ {
		places, err := p.Search(context.Background(), "Grain & Grit Hamilton", -79.9, 43.25)
		if err != nil || len(places) != 1 || places[0].ID != "N12" || places[0].Label != "Grain & Grit, Hamilton" {
			t.Fatalf("places=%v err=%v", places, err)
		}
	}
	if calls != 1 {
		t.Fatalf("cache missed: %d calls", calls)
	}
	if _, err := p.Search(context.Background(), "Different place", -79.9, 43.25); err != ErrUnavailable {
		t.Fatal("upstream rate limit bypassed")
	}
}

func TestPhotonBoundsAndRedirects(t *testing.T) {
	for _, body := range []string{`invalid JSON`, `{"features":` + string(make([]byte, 128<<10)) + `}`} {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { fmt.Fprint(w, body) }))
		_, err := NewPhoton(server.URL, server.Client()).Search(context.Background(), "Test", 0, 0)
		server.Close()
		if err != ErrUnavailable {
			t.Fatal("invalid or oversized upstream body accepted")
		}
	}
	reached := false
	target := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { reached = true }))
	defer target.Close()
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { http.Redirect(w, r, target.URL, 302) }))
	defer server.Close()
	_, err := NewPhoton(server.URL, server.Client()).Search(context.Background(), "Test", 0, 0)
	if err != ErrUnavailable || reached {
		t.Fatal("upstream redirect followed")
	}
}

func TestCafeLookupRequiresRealCafeTagsAndNearbyCoordinates(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("osm_tag") != "amenity:cafe" || r.URL.Query().Get("include") != "osm.amenity.cafe" || r.URL.Query().Get("bbox") == "" {
			t.Error("cafe lookup is not constrained")
		}
		fmt.Fprint(w, `{"features":[{"geometry":{"type":"Point","coordinates":[-79.9,43.25]},"properties":{"osm_id":1,"osm_type":"N","name":"Real coffee","osm_key":"amenity","osm_value":"cafe"}},{"geometry":{"type":"Point","coordinates":[-79.9,43.25]},"properties":{"osm_id":2,"osm_type":"N","name":"Not a cafe","osm_key":"shop","osm_value":"bicycle"}},{"geometry":{"type":"Point","coordinates":[0,0]},"properties":{"osm_id":3,"osm_type":"N","name":"Far cafe","osm_key":"amenity","osm_value":"cafe"}}]}`)
	}))
	defer server.Close()
	places, err := NewPhoton(server.URL, server.Client()).Cafes(context.Background(), -79.9, 43.25)
	if err != nil || len(places) != 1 || places[0].Label != "Real coffee" {
		t.Fatalf("invalid cafe evidence: %v %v", places, err)
	}
}

func TestNamedCafeSearchDoesNotSubstituteAnotherBusinessOrCity(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, `{"features":[{"geometry":{"type":"Point","coordinates":[-80.31,43.36]},"properties":{"osm_id":1,"osm_type":"N","name":"Coffee Culture","city":"Cambridge","state":"Ontario","country":"Canada","osm_key":"amenity","osm_value":"cafe"}},{"geometry":{"type":"Point","coordinates":[-80.31,43.36]},"properties":{"osm_id":2,"osm_type":"N","name":"Disko Coffee","city":"Cambridge","state":"Ontario","country":"Canada","osm_key":"amenity","osm_value":"cafe"}},{"geometry":{"type":"Point","coordinates":[-79.4,43.6]},"properties":{"osm_id":3,"osm_type":"N","name":"Disko Coffee","city":"Toronto","state":"Ontario","country":"Canada","osm_key":"amenity","osm_value":"cafe"}}]}`)
	}))
	defer server.Close()
	places, err := NewPhoton(server.URL, server.Client()).SearchCafes(context.Background(), "Disko Coffee, Cambridge, ON", -79.9, 43.25)
	if err != nil || len(places) != 1 || places[0].ID != "N2" {
		t.Fatalf("named café substituted: %+v %v", places, err)
	}
	if !matchesCafeName("Grain & Grit, Hamilton, ON", "Grain and Grit", "Hamilton", "Ontario", "Canada") {
		t.Fatal("punctuation prevented a real name match")
	}
}
