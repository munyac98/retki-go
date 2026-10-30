package assistant

import "encoding/json"

// Give Claude the actual form contracts, rather than hoping free-form JSON matches
// HTML field names and types. Validation still runs independently on the server.
func schemaFor(ctx Context) json.RawMessage {
	if ctx.Scope != "form" {
		return routeSchema()
	}
	variants := make([]any, 0, len(ctx.Forms))
	for _, form := range ctx.Forms {
		fields := map[string]any{}
		for name := range form.Fields {
			field := map[string]any{"type": "string"}
			switch name {
			case "name", "city":
				field["maxLength"] = 100
			case "description", "notes":
				field["maxLength"] = 2000
			case "meetup_name":
				field["maxLength"] = 150
			case "meetup_address":
				field["maxLength"] = 300
			case "day_of_week":
				field["enum"] = []string{"0", "1", "2", "3", "4", "5", "6"}
			case "ride_types":
				field = map[string]any{"type": "array", "maxItems": 3, "uniqueItems": true, "items": map[string]any{"type": "string", "enum": []string{"road", "gravel", "mountain_bike"}}}
			}
			if options, ok := form.Options[name]; ok && name != "ride_types" {
				values := make([]string, 0, len(options))
				for _, option := range options {
					values = append(values, option.Value)
				}
				field["enum"] = values
			}
			fields[name] = field
		}
		properties := map[string]any{
			"type":   map[string]any{"type": "string", "enum": []string{"form.update"}},
			"target": map[string]any{"type": "string", "enum": []string{form.ID}},
			"values": map[string]any{"type": "object", "additionalProperties": false, "minProperties": 1, "properties": fields},
		}
		if form.ID == "repeat" && form.Mode == "create" {
			fields["occurrences"] = map[string]any{"type": "integer", "minimum": 1, "maximum": 52, "description": "AI-only input for N weekly rides/weeks. The app calculates the inclusive last date; do not supply ends_on with this."}
		}

		variants = append(variants, map[string]any{
			"type": "object", "additionalProperties": false, "required": []string{"type", "target", "values"},
			"properties": properties,
		})
	}
	raw, _ := json.Marshal(map[string]any{
		"type": "object", "additionalProperties": false, "required": []string{"message", "changes"},
		"properties": map[string]any{
			"message":  map[string]any{"type": "string", "maxLength": 600},
			"question": map[string]any{"type": "string", "maxLength": 300},
			"deferred": map[string]any{"type": "array", "maxItems": 6, "items": map[string]any{"type": "string", "maxLength": 200}},
			"changes":  map[string]any{"type": "array", "maxItems": 1, "items": map[string]any{"anyOf": variants}},
		},
	})
	return raw
}

func routeSchema() json.RawMessage {
	var schema map[string]any
	_ = json.Unmarshal(proposalSchema, &schema)
	changes := schema["properties"].(map[string]any)["changes"].(map[string]any)
	generic := changes["items"].(map[string]any)
	types := generic["properties"].(map[string]any)["type"].(map[string]any)
	var edits []any
	for _, value := range types["enum"].([]any) {
		if value != "route.plan" && value != "form.update" {
			edits = append(edits, value)
		}
	}
	types["enum"] = edits
	text := map[string]any{"type": "string", "minLength": 2, "maxLength": 150}
	fraction := map[string]any{"type": "number", "minimum": .05, "maximum": .95}
	plan := map[string]any{"type": "object", "additionalProperties": false, "required": []string{"type", "values"}, "properties": map[string]any{
		"type": map[string]any{"type": "string", "enum": []string{"route.plan"}},
		"values": map[string]any{"type": "object", "additionalProperties": false, "required": []string{"useCurrentStart", "rideType", "stops", "cafe", "cafeFraction", "preference", "quietRoads", "useExisting", "keepFirstKm"}, "properties": map[string]any{
			"startQuery": text, "useCurrentStart": map[string]any{"type": "boolean"}, "distanceKm": map[string]any{"type": "number", "minimum": 0, "maximum": 150, "description": "Use 0 or omit when named stops determine the length. Otherwise an approximate 5–150 km target."},
			"rideType": map[string]any{"type": "string", "enum": []string{"road", "gravel", "mountain_bike"}},
			"stops":    map[string]any{"type": "array", "maxItems": 4, "items": map[string]any{"type": "object", "additionalProperties": false, "required": []string{"query", "fraction"}, "properties": map[string]any{"query": text, "fraction": fraction, "kind": map[string]any{"type": "string", "enum": []string{"cafe"}}}}},
			"cafe":     map[string]any{"type": "boolean"}, "cafeFraction": map[string]any{"type": "number", "minimum": .1, "maximum": .9},
			"allowRetracing": map[string]any{"type": "boolean", "description": "False by default. True only for an explicitly requested out-and-back or same-road return."}, "quietRoads": map[string]any{"type": "boolean"}, "preference": map[string]any{"type": "string", "enum": []string{"balanced", "less_climbing", "more_climbing"}}, "useExisting": map[string]any{"type": "boolean"}, "keepFirstKm": map[string]any{"type": "number", "minimum": 0, "maximum": 119},
		}},
	}}
	changes["items"] = map[string]any{"anyOf": []any{generic, plan}}
	raw, _ := json.Marshal(schema)
	return raw
}
