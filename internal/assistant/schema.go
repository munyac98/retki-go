package assistant

import "encoding/json"

// Give Claude the actual form contracts, rather than hoping free-form JSON matches
// HTML field names and types. Validation still runs independently on the server.
func schemaFor(ctx Context) json.RawMessage {
	if ctx.Scope != "form" {
		return proposalSchema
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
		variants = append(variants, map[string]any{
			"type": "object", "additionalProperties": false, "required": []string{"type", "target", "values"},
			"properties": map[string]any{
				"type":   map[string]any{"type": "string", "enum": []string{"form.update"}},
				"target": map[string]any{"type": "string", "enum": []string{form.ID}},
				"values": map[string]any{"type": "object", "additionalProperties": false, "minProperties": 1, "properties": fields},
			},
		})
	}
	raw, _ := json.Marshal(map[string]any{
		"type": "object", "additionalProperties": false, "required": []string{"message", "changes"},
		"properties": map[string]any{
			"message": map[string]any{"type": "string", "maxLength": 600},
			"changes": map[string]any{"type": "array", "maxItems": 1, "items": map[string]any{"anyOf": variants}},
		},
	})
	return raw
}
