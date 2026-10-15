package routes

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func encodeSurfaceTestPolyline(points []Point) string {
	var result strings.Builder
	lat, lng := int64(0), int64(0)
	write := func(delta int64) {
		value := delta << 1
		if delta < 0 {
			value = ^value
		}
		for value >= 32 {
			result.WriteByte(byte((value&31)|32) + 63)
			value >>= 5
		}
		result.WriteByte(byte(value) + 63)
	}
	for _, point := range points {
		nextLat, nextLng := int64(point.Latitude*1e6), int64(point.Longitude*1e6)
		write(nextLat - lat)
		write(nextLng - lng)
		lat, lng = nextLat, nextLng
	}
	return result.String()
}

func TestSurfaceAnalysisDistinguishesGravelCompactedAndUnknownAndCaches(t *testing.T) {
	points := []Point{{Latitude: 43, Longitude: -79}, {Latitude: 43.001, Longitude: -79}, {Latitude: 43.002, Longitude: -79}, {Latitude: 43.003, Longitude: -79}}
	calls := 0
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		var input map[string]any
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
			t.Error(err)
		}
		if r.URL.Path != "/trace_attributes" || input["shape_match"] != "walk_or_snap" {
			t.Errorf("unexpected provider request: %s", r.URL.Path)
		}
		json.NewEncoder(w).Encode(map[string]any{"shape": encodeSurfaceTestPolyline(points), "edges": []map[string]any{
			{"surface": "gravel", "length": 0.111, "begin_shape_index": 0, "end_shape_index": 1},
			{"surface": "compacted", "length": 0.111, "begin_shape_index": 1, "end_shape_index": 2},
			{"unpaved": true, "length": 0.111, "begin_shape_index": 2, "end_shape_index": 3},
		}})
	}))
	defer server.Close()
	analyzer := NewSurfaceAnalyzer(server.URL, server.Client())
	report, err := analyzer.Analyze(context.Background(), points)
	if err != nil {
		t.Fatal(err)
	}
	if len(report.Segments) != 3 || report.Totals["gravel"] != 111 || report.Totals["compacted"] != 111 || report.Totals["unknown"] != 111 {
		t.Fatalf("incorrect surface breakdown: %+v", report)
	}
	if _, err := analyzer.Analyze(context.Background(), points); err != nil {
		t.Fatal(err)
	}
	if calls != 1 {
		t.Fatalf("provider calls=%d, want cache hit", calls)
	}
	annotations, _ := json.Marshal(RouteAnnotations{Version: 2, Surface: &report, Guides: []RouteGuide{}, Sections: []RouteSection{}, Markers: []RouteMarker{}})
	preserved, err := normalizeDrawnAnnotations(annotations, points)
	if err != nil {
		t.Fatal(err)
	}
	var decoded RouteAnnotations
	json.Unmarshal(preserved, &decoded)
	if decoded.Surface == nil {
		t.Fatal("surface report lost on save")
	}
	changed := append([]Point(nil), points...)
	changed[1].Longitude += 0.001
	cleared, err := normalizeDrawnAnnotations(annotations, changed)
	if err != nil {
		t.Fatal(err)
	}
	json.Unmarshal(cleared, &decoded)
	// Unmarshal into a fresh value because absent fields intentionally do not reset a Go struct.
	var stale RouteAnnotations
	json.Unmarshal(cleared, &stale)
	if stale.Surface != nil {
		t.Fatal("stale surface report survived a geometry change")
	}
}

func TestSurfaceAnalysisRejectsMatchOnAnotherRoad(t *testing.T) {
	points := []Point{{Latitude: 43, Longitude: -79}, {Latitude: 43.001, Longitude: -79}}
	wrong := []Point{{Latitude: 44, Longitude: -79}, {Latitude: 44.001, Longitude: -79}}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		json.NewEncoder(w).Encode(map[string]any{"shape": encodeSurfaceTestPolyline(wrong), "edges": []map[string]any{{"surface": "gravel", "length": 0.111, "begin_shape_index": 0, "end_shape_index": 1}}})
	}))
	defer server.Close()
	_, err := NewSurfaceAnalyzer(server.URL, server.Client()).Analyze(context.Background(), points)
	if !errors.Is(err, ErrNoRoute) {
		t.Fatalf("error=%v, want no reliable match", err)
	}
}

func TestSurfacePolylineRejectsMalformedInput(t *testing.T) {
	for _, input := range []string{"_", "~~~~~~~", "\x00"} {
		if _, err := decodeSurfacePolyline(input); err == nil {
			t.Fatalf("accepted malformed polyline %q", input)
		}
	}
}
