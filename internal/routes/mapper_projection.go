package routes

import (
	"encoding/json"
	"math"
	"slices"
	"strings"
)

// MapperProjection contains derived compatibility data. MapperDocument remains
// authoritative; geometry columns are read-optimized projections, not inputs.
type MapperProjection struct {
	Name, RideType        string
	Points, Waypoints     []Point
	Annotations, Variants json.RawMessage
}
type mapperCoordinateValue struct{ Longitude, Latitude float64 }

func (c mapperCoordinateValue) point() Point {
	return Point{Longitude: c.Longitude, Latitude: c.Latitude}
}

type mapperWaypointValue struct {
	ID         string
	Coordinate mapperCoordinateValue
}
type mapperSegmentValue struct {
	ID         string
	Geometry   struct{ Coordinates []mapperCoordinateValue }
	Elevations []float64
}
type mapperAnchorValue struct {
	SegmentID string `json:"segmentId"`
	Offset    float64
}
type mapperSectionValue struct {
	ID, Name, AnnotationTypeID string
	Start, End                 mapperAnchorValue
}
type mapperMarkerValue struct {
	ID, Label, Kind string
	Anchor          mapperAnchorValue
}
type mapperStyleValue struct {
	Color     string
	Width     float64
	Dash      []float64
	Direction struct {
		Enabled *bool
		Icon    string
	}
}
type mapperPathValue struct {
	Closed    bool
	Waypoints []mapperWaypointValue
	Segments  []mapperSegmentValue
	Sections  []mapperSectionValue
	Markers   []mapperMarkerValue
}
type mapperVariantValue struct {
	ID, Name, SourceVariantID string
	Closed                    bool
	WaypointIDs               []string
	Traversal                 []struct{ SegmentID, Direction string }
	Sections                  []mapperSectionValue
	Markers                   []mapperMarkerValue
	Style                     mapperStyleValue
}
type mapperDocumentValue struct {
	mapperPathValue
	Name, ActiveVariantID string
	Style                 mapperStyleValue
	AnnotationTypes       []RouteGuide
	Variants              []mapperVariantValue
	VariantNetwork        struct {
		Waypoints []mapperWaypointValue
		Segments  []mapperSegmentValue
	}
	Extensions map[string]map[string]json.RawMessage
}

func decodeMapper(raw json.RawMessage) (mapperDocumentValue, error) {
	var document mapperDocumentValue
	if !validMapperDocument(raw) || json.Unmarshal(raw, &document) != nil {
		return document, ErrInvalidInput
	}
	return document, nil
}

// ProjectMapperDocument is the single write boundary for modern builder saves.
// All legacy paths and metrics are generated here, never trusted from a client.
func ProjectMapperDocument(raw json.RawMessage, fallbackRideType string) (MapperProjection, error) {
	document, err := decodeMapper(raw)
	if err != nil {
		return MapperProjection{}, err
	}
	if !validRideType(fallbackRideType) {
		return MapperProjection{}, ErrInvalidInput
	}
	stored, err := compactMapperDocument(raw, document)
	if err != nil {
		return MapperProjection{}, err
	}
	envelope := RouteVariants{Version: 2, MapperDocument: stored, RideType: fallbackRideType, ActiveVariantID: document.ActiveVariantID}
	variants := document.Variants
	if len(variants) == 0 {
		variants = []mapperVariantValue{{ID: "primary", Name: document.Name}}
		envelope.ActiveVariantID = "primary"
	}
	var primary VariantPath
	var primaryName string
	total := 0
	seen := map[string]bool{}
	for index, variant := range variants {
		if !variantIDPattern.MatchString(variant.ID) || seen[variant.ID] || (variant.SourceVariantID != "" && !seen[variant.SourceVariantID]) {
			return MapperProjection{}, ErrInvalidInput
		}
		path, err := document.projectPath(variant.ID, fallbackRideType)
		if err != nil {
			return MapperProjection{}, err
		}
		total += len(path.Points)
		if total > 30000 {
			return MapperProjection{}, ErrInvalidInput
		}
		name := variant.Name
		if index == 0 {
			name = document.Name
			primary = path
		}
		name, _, err = normalizeMetadata(name, path.RideType)
		if err != nil {
			return MapperProjection{}, err
		}
		if index == 0 {
			primaryName = name
		}
		distance, gain := circuitMetrics(path.Points, path.Annotations)
		envelope.Variants = append(envelope.Variants, RouteVariant{ID: variant.ID, Name: name, SourceVariantID: variant.SourceVariantID, DistanceM: distance, ElevationGainM: gain, RideType: path.RideType})
		seen[variant.ID] = true
	}
	if !seen[envelope.ActiveVariantID] {
		return MapperProjection{}, ErrInvalidInput
	}
	encoded, err := json.Marshal(envelope)
	return MapperProjection{Name: primaryName, RideType: primary.RideType, Points: primary.Points, Waypoints: primary.Waypoints, Annotations: primary.Annotations, Variants: encoded}, err
}

func (document mapperDocumentValue) variantPath(id string) (mapperPathValue, mapperStyleValue, error) {
	if len(document.Variants) == 0 {
		return document.mapperPathValue, document.Style, nil
	}
	var selected *mapperVariantValue
	for index := range document.Variants {
		if document.Variants[index].ID == id {
			selected = &document.Variants[index]
			break
		}
	}
	if selected == nil {
		return mapperPathValue{}, mapperStyleValue{}, ErrInvalidInput
	}
	waypoints := make(map[string]mapperWaypointValue, len(document.VariantNetwork.Waypoints))
	segments := make(map[string]mapperSegmentValue, len(document.VariantNetwork.Segments))
	for _, waypoint := range document.VariantNetwork.Waypoints {
		waypoints[waypoint.ID] = waypoint
	}
	for _, segment := range document.VariantNetwork.Segments {
		segments[segment.ID] = segment
	}
	path := mapperPathValue{Closed: selected.Closed, Sections: selected.Sections, Markers: selected.Markers}
	for _, id := range selected.WaypointIDs {
		waypoint, ok := waypoints[id]
		if !ok {
			return path, selected.Style, ErrInvalidInput
		}
		path.Waypoints = append(path.Waypoints, waypoint)
	}
	for _, traversal := range selected.Traversal {
		segment, ok := segments[traversal.SegmentID]
		if !ok {
			return path, selected.Style, ErrInvalidInput
		}
		if traversal.Direction == "reverse" {
			segment.Geometry.Coordinates = slices.Clone(segment.Geometry.Coordinates)
			slices.Reverse(segment.Geometry.Coordinates)
			segment.Elevations = slices.Clone(segment.Elevations)
			slices.Reverse(segment.Elevations)
		}
		path.Segments = append(path.Segments, segment)
	}
	return path, selected.Style, nil
}

func (document mapperDocumentValue) inheritedExtension(plugin, id string) json.RawMessage {
	values := document.Extensions[plugin]
	for range 12 {
		if value := values[id]; len(value) > 0 {
			return value
		}
		parent := ""
		for _, variant := range document.Variants {
			if variant.ID == id {
				parent = variant.SourceVariantID
				break
			}
		}
		if parent == "" {
			break
		}
		id = parent
	}
	return values["primary"]
}

func (document mapperDocumentValue) projectPath(id, fallbackRideType string) (VariantPath, error) {
	path, style, err := document.variantPath(id)
	if err != nil {
		return VariantPath{}, err
	}
	result := VariantPath{RideType: fallbackRideType}
	var profile string
	if json.Unmarshal(document.inheritedExtension("retki.routing", id), &profile) == nil && validRideType(profile) {
		result.RideType = profile
	}
	lengths := make([]float64, len(path.Segments))
	starts := make([]float64, len(path.Segments))
	total := 0.0
	for index, segment := range path.Segments {
		starts[index] = total
		for pointIndex, c := range segment.Geometry.Coordinates {
			if pointIndex > 0 {
				lengths[index] += HaversineMeters(segment.Geometry.Coordinates[pointIndex-1].point(), c.point())
			}
			// The mapper's flat compatibility path drops shared starts after the first leg.
			if index > 0 && pointIndex == 0 {
				continue
			}
			point := c.point()
			if len(segment.Elevations) == len(segment.Geometry.Coordinates) {
				point.Elevation = segment.Elevations[pointIndex]
				point.hasElevation = true
			}
			result.Points = append(result.Points, point)
		}
		total += lengths[index]
	}
	for _, waypoint := range path.Waypoints {
		result.Waypoints = append(result.Waypoints, waypoint.Coordinate.point())
	}
	if !validDrawnPoints(result.Points, result.Waypoints) || total <= 0 {
		return result, ErrInvalidInput
	}
	offset := func(anchor mapperAnchorValue) (float64, bool) {
		for index, segment := range path.Segments {
			if segment.ID == anchor.SegmentID {
				return (starts[index] + lengths[index]*anchor.Offset) / total, true
			}
		}
		return 0, false
	}
	annotations := RouteAnnotations{Version: 2, Laps: 1, Guides: []RouteGuide{}, Sections: []RouteSection{}, Markers: []RouteMarker{}}
	for _, guide := range document.AnnotationTypes {
		guide.Label = truncateMapperText(guide.Label, 32)
		annotations.Guides = append(annotations.Guides, guide)
	}
	for _, section := range path.Sections {
		start, okStart := offset(section.Start)
		end, okEnd := offset(section.End)
		if !okStart || !okEnd {
			return result, ErrInvalidInput
		}
		if end <= start {
			continue
		}
		guide := section.AnnotationTypeID
		if guide == "" {
			guide = "custom"
		}
		annotations.Sections = append(annotations.Sections, RouteSection{ID: section.ID, GuideID: guide, Label: truncateMapperText(section.Name, 80), StartM: start * total, EndM: end * total})
	}
	for _, marker := range path.Markers {
		at, ok := offset(marker.Anchor)
		if !ok {
			return result, ErrInvalidInput
		}
		kind := "REGROUP"
		if marker.Kind == "water" {
			kind = "WATER"
		}
		if marker.Kind == "hazard" {
			kind = "CAUTION"
		}
		annotations.Markers = append(annotations.Markers, RouteMarker{ID: marker.ID, Type: kind, Label: truncateMapperText(marker.Label, 80), DistanceM: at * total})
	}
	if path.Closed {
		var laps int
		if json.Unmarshal(document.inheritedExtension("retki.circuit", id), &laps) == nil && laps >= 1 && laps <= maxCircuitLaps {
			annotations.Laps = laps
		}
	}
	var circuits []struct {
		ID, Name   string
		Start, End mapperAnchorValue
		Laps       int
	}
	if value := document.inheritedExtension("retki.circuitSections", id); len(value) > 0 && json.Unmarshal(value, &circuits) != nil {
		return result, ErrInvalidInput
	}
	for _, circuit := range circuits {
		start, okStart := offset(circuit.Start)
		end, okEnd := offset(circuit.End)
		if !okStart || !okEnd {
			return result, ErrInvalidInput
		}
		annotations.Circuits = append(annotations.Circuits, RouteCircuit{ID: circuit.ID, Name: truncateMapperText(circuit.Name, 80), StartOffset: start, EndOffset: end, Laps: circuit.Laps})
	}
	var surface struct{ Report *SurfaceReport }
	if json.Unmarshal(document.inheritedExtension("retki.surfaces", id), &surface) == nil {
		annotations.Surface = surface.Report
	}
	color := style.Color
	if color == "" {
		color = "#2563eb"
	}
	width := int(math.Round(style.Width))
	if width == 0 {
		width = 6
	}
	width = max(3, min(9, width))
	icon := style.Direction.Icon
	if !validDirectionIcon(icon) {
		icon = "arrow"
	}
	if style.Direction.Enabled != nil && !*style.Direction.Enabled {
		icon = "none"
	}
	pattern := "solid"
	if len(style.Dash) > 0 {
		pattern = "dashed"
	}
	annotations.Appearance = &RouteAppearance{Color: color, Width: width, DirectionIcon: icon, Pattern: pattern, Gradient: "none"}
	raw, err := json.Marshal(annotations)
	if err != nil {
		return result, err
	}
	result.Annotations, err = normalizeDrawnAnnotations(raw, result.Points)
	return result, err
}

func truncateMapperText(text string, limit int) string {
	text = strings.TrimSpace(text)
	if len(text) <= limit {
		return text
	}
	end := 0
	for index := range text {
		if index > limit {
			break
		}
		end = index
	}
	return text[:end]
}

// Version-2 envelopes store shared graph geometry once. The client adapter
// materializes the active editing view from the variant traversal on read.
func compactMapperDocument(raw json.RawMessage, document mapperDocumentValue) (json.RawMessage, error) {
	if len(document.Variants) == 0 {
		return raw, nil
	}
	var value map[string]json.RawMessage
	if err := json.Unmarshal(raw, &value); err != nil {
		return nil, ErrInvalidInput
	}
	for _, key := range []string{"waypoints", "segments", "sections", "markers"} {
		value[key] = json.RawMessage(`[]`)
	}
	return json.Marshal(value)
}

// Metadata-only forms must update the canonical graph and its projections atomically.
func updateMapperMetadata(raw json.RawMessage, name, rideType string) (MapperProjection, error) {
	document, err := decodeMapper(raw)
	if err != nil {
		return MapperProjection{}, err
	}
	var value map[string]json.RawMessage
	if json.Unmarshal(raw, &value) != nil {
		return MapperProjection{}, ErrInvalidInput
	}
	value["name"], _ = json.Marshal(name)
	if document.Extensions == nil {
		document.Extensions = map[string]map[string]json.RawMessage{}
	}
	profiles := document.Extensions["retki.routing"]
	if profiles == nil {
		profiles = map[string]json.RawMessage{}
	}
	profile, _ := json.Marshal(rideType)
	profiles["primary"] = profile
	if len(document.Variants) > 0 {
		profiles[document.Variants[0].ID] = profile
	}
	document.Extensions["retki.routing"] = profiles
	value["extensions"], _ = json.Marshal(document.Extensions)
	updated, err := json.Marshal(value)
	if err != nil {
		return MapperProjection{}, err
	}
	return ProjectMapperDocument(updated, rideType)
}
