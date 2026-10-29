package assistant

import (
	"encoding/json"
	"testing"
)

func TestFormToolSchemaRestrictsTargetsAndUsesHTMLFieldTypes(t *testing.T) {
	ctx := Context{Scope: "form", Forms: []Form{{ID: "repeat", Mode: "create", Fields: map[string]json.RawMessage{"day_of_week": json.RawMessage(`""`), "ride_types": json.RawMessage(`["road"]`)}}}}
	var schema map[string]any
	if err := json.Unmarshal(schemaFor(ctx), &schema); err != nil {
		t.Fatal(err)
	}
	changes := schema["properties"].(map[string]any)["changes"].(map[string]any)
	if changes["maxItems"] != float64(1) {
		t.Fatal("must review one form at a time")
	}
	item := changes["items"].(map[string]any)["anyOf"].([]any)[0].(map[string]any)["properties"].(map[string]any)
	fields := item["values"].(map[string]any)["properties"].(map[string]any)
	if fields["day_of_week"].(map[string]any)["type"] != "string" || fields["ride_types"].(map[string]any)["type"] != "array" {
		t.Fatal("tool schema must agree with form field types")
	}
	if fields["occurrences"].(map[string]any)["type"] != "integer" {
		t.Fatal("repeat count must be a typed value alongside the other form inputs")
	}
	if item["values"].(map[string]any)["additionalProperties"] != false {
		t.Fatal("unknown form fields must be forbidden")
	}
	if _, ok := fields["visibility"]; ok {
		t.Fatal("access changes must not be offered")
	}
}
