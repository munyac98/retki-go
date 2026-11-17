package routes

import (
	"encoding/json"
	"math"
)

// Preserve the mapper's complete graph, anchors and styles instead of flattening
// away editable state. The parent route's existing authorization covers it.
func validMapperDocument(raw json.RawMessage) bool {
	if len(raw) > MaxPresentationDocumentBytes {
		return false
	}
	var doc map[string]any
	if json.Unmarshal(raw, &doc) != nil || doc["schemaVersion"] != float64(1) {
		return false
	}
	name, ok := doc["name"].(string)
	if !ok || len(name) == 0 || len(name) > 100 {
		return false
	}
	if !mapperID(doc["id"]) {
		return false
	}
	if extensions, ok := doc["extensions"].(map[string]any); ok {
		if value, exists := extensions["retki.presentation"]; exists {
			if !validPresentation(value) {
				return false
			}
			delete(extensions, "retki.presentation")
		}
		if value, exists := extensions["retki.circuitSections"]; exists && !validMapperCircuits(value) {
			return false
		}
	}
	// Only the validated presentation may contain larger image strings.
	geometry, err := json.Marshal(doc)
	if err != nil || len(geometry) > 1<<20 {
		return false
	}

	nodes, points := 0, 0
	var walk func(any, int) bool
	walk = func(value any, depth int) bool {
		nodes++
		if depth > 32 || nodes > 180000 {
			return false
		}
		switch value := value.(type) {
		case map[string]any:
			if len(value) > 32 {
				return false
			}
			for key, item := range value {
				if len(key) > 80 || key == "__proto__" || key == "constructor" || key == "prototype" {
					return false
				}
				if key == "coordinates" {
					coords, ok := item.([]any)
					if !ok || len(coords) < 2 || len(coords) > 10000 {
						return false
					}
					points += len(coords)
					if points > 30000 {
						return false
					}
					for _, c := range coords {
						if !mapperCoordinate(c) {
							return false
						}
					}
				}
				if (key == "coordinate" && !mapperCoordinate(item)) || (key == "offset" && !mapperOffset(item)) {
					return false
				}
				if key == "style" && !validMapperStyle(item) {
					return false
				}
				if !walk(item, depth+1) {
					return false
				}
			}
		case []any:
			if len(value) > 30000 {
				return false
			}
			for _, item := range value {
				if !walk(item, depth+1) {
					return false
				}
			}
		case string:
			if len(value) > 2000 {
				return false
			}
		case float64:
			if math.IsNaN(value) || math.IsInf(value, 0) {
				return false
			}
		case bool, nil:
		default:
			return false
		}
		return true
	}
	if !walk(doc, 0) {
		return false
	}
	waypoints := map[string]bool{}
	segments := map[string]bool{}
	addWaypoints := func(value any) bool {
		list, ok := value.([]any)
		if !ok || len(list) > MaxSavedRouteWaypoints {
			return false
		}
		for _, item := range list {
			w, ok := item.(map[string]any)
			if !ok || !mapperID(w["id"]) || !mapperCoordinate(w["coordinate"]) {
				return false
			}
			waypoints[w["id"].(string)] = true
		}
		return true
	}
	var network map[string]any
	if doc["variantNetwork"] != nil {
		var ok bool
		network, ok = doc["variantNetwork"].(map[string]any)
		if !ok || !addWaypoints(network["waypoints"]) {
			return false
		}
	}
	if !addWaypoints(doc["waypoints"]) {
		return false
	}
	addSegments := func(value any) bool {
		list, ok := value.([]any)
		if !ok || len(list) > 600 {
			return false
		}
		for _, item := range list {
			s, ok := item.(map[string]any)
			if !ok || !mapperID(s["id"]) {
				return false
			}
			start, _ := s["startWaypointId"].(string)
			end, _ := s["endWaypointId"].(string)
			g, ok := s["geometry"].(map[string]any)
			if !ok || g["type"] != "LineString" || !waypoints[start] || !waypoints[end] {
				return false
			}
			coordinates, ok := g["coordinates"].([]any)
			if !ok || len(coordinates) < 2 {
				return false
			}
			if s["elevations"] != nil {
				elevations, ok := s["elevations"].([]any)
				if !ok || len(elevations) != len(coordinates) {
					return false
				}
				for _, e := range elevations {
					if !mapperNumber(e, -15000, 15000) {
						return false
					}
				}
			}
			segments[s["id"].(string)] = true
		}
		return true
	}
	if network != nil && !addSegments(network["segments"]) {
		return false
	}
	if !addSegments(doc["segments"]) {
		return false
	}
	anchor := func(value any) bool {
		a, ok := value.(map[string]any)
		if !ok {
			return false
		}
		id, _ := a["segmentId"].(string)
		return segments[id] && mapperNumber(a["offset"], 0, 1)
	}
	annotations := func(value map[string]any) bool {
		sections, ok := value["sections"].([]any)
		if !ok || len(sections) > 30 {
			return false
		}
		for _, item := range sections {
			s, ok := item.(map[string]any)
			if !ok || !mapperID(s["id"]) || !anchor(s["start"]) || !anchor(s["end"]) {
				return false
			}
		}
		markers, ok := value["markers"].([]any)
		if !ok || len(markers) > 50 {
			return false
		}
		for _, item := range markers {
			m, ok := item.(map[string]any)
			if !ok || !mapperID(m["id"]) || !anchor(m["anchor"]) {
				return false
			}
		}
		return true
	}
	if !annotations(doc) {
		return false
	}
	types, ok := doc["annotationTypes"].([]any)
	if !ok || len(types) > 12 {
		return false
	}
	for _, item := range types {
		t, ok := item.(map[string]any)
		if !ok || !mapperID(t["id"]) {
			return false
		}
		color, ok := t["color"].(string)
		if !ok || !routeGuideColor.MatchString(color) {
			return false
		}
	}
	if doc["variants"] != nil {
		variants, ok := doc["variants"].([]any)
		if !ok || len(variants) > 12 {
			return false
		}
		seen := map[string]bool{}
		for _, item := range variants {
			v, ok := item.(map[string]any)
			if !ok || !mapperID(v["id"]) || seen[v["id"].(string)] {
				return false
			}
			seen[v["id"].(string)] = true
			if !annotations(v) {
				return false
			}
			ids, ok := v["waypointIds"].([]any)
			if !ok || len(ids) > MaxSavedRouteWaypoints {
				return false
			}
			for _, id := range ids {
				key, ok := id.(string)
				if !ok || !waypoints[key] {
					return false
				}
			}
			traversal, ok := v["traversal"].([]any)
			if !ok || len(traversal) > MaxSavedRouteWaypoints {
				return false
			}
			for _, item := range traversal {
				t, ok := item.(map[string]any)
				if !ok {
					return false
				}
				id, _ := t["segmentId"].(string)
				if !segments[id] || (t["direction"] != "forward" && t["direction"] != "reverse") {
					return false
				}
			}
		}
		if len(variants) > 0 {
			active, _ := doc["activeVariantId"].(string)
			if !seen[active] {
				return false
			}
		}
	}
	return true
}

func validMapperCircuits(value any) bool {
	variants, ok := value.(map[string]any)
	if !ok || len(variants) > 13 {
		return false
	}
	for key, raw := range variants {
		if !variantIDPattern.MatchString(key) {
			return false
		}
		sections, ok := raw.([]any)
		if !ok || len(sections) > maxCircuitSections {
			return false
		}
		seen := map[string]bool{}
		for _, rawSection := range sections {
			section, ok := rawSection.(map[string]any)
			if !ok {
				return false
			}
			id, ok := section["id"].(string)
			if !ok || !variantIDPattern.MatchString(id) || seen[id] {
				return false
			}
			seen[id] = true
			name, ok := section["name"].(string)
			if !ok || len(name) > 80 {
				return false
			}
			laps, ok := section["laps"].(float64)
			if !ok || math.Trunc(laps) != laps || laps < 2 || laps > maxCircuitLaps {
				return false
			}
			for _, boundary := range []string{"start", "end"} {
				anchor, ok := section[boundary].(map[string]any)
				if !ok || !mapperID(anchor["segmentId"]) || !mapperOffset(anchor["offset"]) {
					return false
				}
			}
		}
	}
	return true
}
func mapperID(value any) bool {
	id, ok := value.(string)
	return ok && variantIDPattern.MatchString(id)
}
func mapperNumber(value any, min, max float64) bool {
	n, ok := value.(float64)
	return ok && !math.IsNaN(n) && n >= min && n <= max
}
func mapperCoordinate(value any) bool {
	c, ok := value.(map[string]any)
	return ok && mapperNumber(c["latitude"], -90, 90) && mapperNumber(c["longitude"], -180, 180)
}
func validMapperStyle(value any) bool {
	style, ok := value.(map[string]any)
	if !ok {
		return false
	}
	for key := range style {
		switch key {
		case "color", "casingColor", "gradientColor", "gradientColors", "gradientMode", "colorBy", "width", "opacity", "direction", "dash", "pattern":
		default:
			return false
		}
	}
	for _, key := range []string{"color", "casingColor", "gradientColor"} {
		if style[key] == nil {
			continue
		}
		c, ok := style[key].(string)
		if !ok || !routeGuideColor.MatchString(c) {
			return false
		}
	}
	switch style["colorBy"] {
	case nil, "elevation", "grade": // "grade" is the retired steepness mode, kept so older routes still save.
	default:
		return false
	}
	if colors, present := style["gradientColors"]; present && colors != nil {
		list, ok := colors.([]any)
		if !ok || len(list) < 2 || len(list) > 8 {
			return false
		}
		for _, color := range list {
			if c, ok := color.(string); !ok || !routeGuideColor.MatchString(c) {
				return false
			}
		}
	}
	switch style["gradientMode"] {
	case nil, "blend", "bands", "ribbon":
	default:
		return false
	}
	for key, bounds := range map[string][2]float64{"width": {1, 18}, "opacity": {0, 1}} {
		if style[key] != nil && !mapperNumber(style[key], bounds[0], bounds[1]) {
			return false
		}
	}

	return true
}

// Marker/label offsets are pixel pairs; route anchors use a
// fractional number. Both forms belong to the upstream document schema.
func mapperOffset(value any) bool {
	if pair, ok := value.([]any); ok {
		return len(pair) == 2 && mapperNumber(pair[0], -256, 256) && mapperNumber(pair[1], -256, 256)
	}
	return mapperNumber(value, 0, 1)
}
