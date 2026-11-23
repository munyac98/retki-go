package routes

import (
	"encoding/json"
	"regexp"
)

var variantIDPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,64}$`)

// RouteVariant holds display metadata for a path in the canonical route graph.
type RouteVariant struct {
	ID              string `json:"id"`
	Name            string `json:"name"`
	SourceVariantID string `json:"sourceVariantId,omitempty"`
	RideType        string `json:"rideType,omitempty"`
	DistanceM       int    `json:"distanceMeters"`
	ElevationGainM  int    `json:"elevationGainMeters"`
}
type VariantPath struct {
	Points      []Point         `json:"points"`
	Waypoints   []Point         `json:"waypoints"`
	RideType    string          `json:"rideType"`
	Annotations json.RawMessage `json:"annotations"`
}
type RouteVariants struct {
	RideType        string          `json:"rideType,omitempty"`
	MapperDocument  json.RawMessage `json:"mapperDocument,omitempty"`
	Version         int             `json:"version"`
	ActiveVariantID string          `json:"activeVariantId"`
	Variants        []RouteVariant  `json:"variants"`
}

// VariantOptions returns the route options without loading their geometry.
func (route SavedRoute) VariantOptions() []RouteVariant {
	var doc RouteVariants
	if json.Unmarshal(route.Variants, &doc) != nil || doc.Version != 2 || len(doc.Variants) > 12 {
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
		var envelope RouteVariants
		if json.Unmarshal(route.Variants, &envelope) != nil {
			return SavedRoute{}, ErrInvalidInput
		}
		document, err := decodeMapper(envelope.MapperDocument)
		if err != nil {
			return SavedRoute{}, err
		}
		path, err := document.projectPath(variant.ID, envelope.RideType)
		if err != nil {
			return SavedRoute{}, err
		}
		geometry, err := encodeGeometry(path.Points)
		if err != nil {
			return SavedRoute{}, ErrInvalidInput
		}
		route.Name = variant.Name
		route.RideType = path.RideType
		route.Geometry = geometry
		route.Waypoints, _ = json.Marshal(path.Waypoints)
		route.Annotations = path.Annotations
		route.DistanceM = variant.DistanceM
		route.ElevationGainM = variant.ElevationGainM
		route.VariantID = id
		return route, nil
	}
	return SavedRoute{}, ErrInvalidInput
}
