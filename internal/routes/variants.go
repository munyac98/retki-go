package routes

import (
	"encoding/json"
	"regexp"
)

var variantIDPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,64}$`)

// RouteVariant follows the-mapper's route-owned variant identity and copy lineage.
// Paths are independent snapshots; shared-segment editing is deliberately absent.
type RouteVariant struct {
	ID              string      `json:"id"`
	Name            string      `json:"name"`
	SourceVariantID string      `json:"sourceVariantId,omitempty"`
	Path            VariantPath `json:"path"`
	DistanceM       int         `json:"distanceMeters"`
	ElevationGainM  int         `json:"elevationGainMeters"`
}
type VariantPath struct {
	Points      []Point         `json:"points"`
	Waypoints   []Point         `json:"waypoints"`
	RideType    string          `json:"rideType"`
	Annotations json.RawMessage `json:"annotations"`
}
type RouteVariants struct {
	MapperDocument  json.RawMessage `json:"mapperDocument,omitempty"`
	Version         int             `json:"version"`
	ActiveVariantID string          `json:"activeVariantId"`
	Variants        []RouteVariant  `json:"variants"`
}

func normalizeVariants(inputs []json.RawMessage, name, rideType string, points, waypoints []Point, annotations json.RawMessage) (json.RawMessage, error) {
	if len(inputs) == 0 || len(inputs[0]) == 0 || string(inputs[0]) == "null" {
		return nil, nil
	}
	var doc RouteVariants
	if json.Unmarshal(inputs[0], &doc) != nil || doc.Version != 1 || len(doc.Variants) < 1 || len(doc.Variants) > 12 {
		return nil, ErrInvalidInput
	}
	// Keep A consistent with the primary public route, regardless of the open variant.
	doc.Variants[0].Name = name
	doc.Variants[0].Path = VariantPath{Points: points, Waypoints: waypoints, RideType: rideType, Annotations: annotations}
	if len(doc.MapperDocument) > 0 && !validMapperDocument(doc.MapperDocument) {
		return nil, ErrInvalidInput
	}
	seen := make(map[string]bool)
	total := 0
	for i := range doc.Variants {
		v := &doc.Variants[i]
		if !variantIDPattern.MatchString(v.ID) || seen[v.ID] || (v.SourceVariantID != "" && !seen[v.SourceVariantID]) {
			return nil, ErrInvalidInput
		}
		seen[v.ID] = true
		var err error
		v.Name, v.Path.RideType, err = normalizeMetadata(v.Name, v.Path.RideType)
		if err != nil || !validDrawnPoints(v.Path.Points, v.Path.Waypoints) {
			return nil, ErrInvalidInput
		}
		total += len(v.Path.Points)
		if total > 30000 {
			return nil, ErrInvalidInput
		}
		v.Path.Annotations, err = normalizeDrawnAnnotations(v.Path.Annotations, v.Path.Points)
		if err != nil {
			return nil, err
		}
		v.DistanceM, v.ElevationGainM = circuitMetrics(v.Path.Points, v.Path.Annotations)
	}
	if !seen[doc.ActiveVariantID] {
		return nil, ErrInvalidInput
	}
	return json.Marshal(doc)
}

// VariantOptions ignores legacy alternatives, whose imported shape is different.
func (route SavedRoute) VariantOptions() []RouteVariant {
	var doc RouteVariants
	if json.Unmarshal(route.Variants, &doc) != nil || doc.Version != 1 || len(doc.Variants) > 12 {
		return nil
	}
	if len(doc.Variants) > 0 && (route.VariantID == "" || route.VariantID == doc.Variants[0].ID) {
		doc.Variants[0].Name = route.Name
		doc.Variants[0].DistanceM = route.DistanceM
		doc.Variants[0].ElevationGainM = route.ElevationGainM
	}
	return doc.Variants
}
func (route SavedRoute) WithVariant(id string) (SavedRoute, error) {
	for index, variant := range route.VariantOptions() {
		if variant.ID != id {
			continue
		}
		if index == 0 && route.VariantID == "" {
			route.VariantID = id
			return route, nil
		}
		geometry, err := encodeGeometry(variant.Path.Points)
		if err != nil {
			return SavedRoute{}, ErrInvalidInput
		}
		route.Name = variant.Name
		route.RideType = variant.Path.RideType
		route.Geometry = geometry
		route.Waypoints, _ = json.Marshal(variant.Path.Waypoints)
		route.Annotations = variant.Path.Annotations
		route.DistanceM = variant.DistanceM
		route.ElevationGainM = variant.ElevationGainM
		route.VariantID = id
		return route, nil
	}
	return SavedRoute{}, ErrInvalidInput
}
