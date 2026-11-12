package routes

import "testing"

func TestValidMapperStyleAcceptsGradientsAndGradeColouring(t *testing.T) {
	valid := []map[string]any{
		{"color": "#285b4d"},
		{"color": "#285b4d", "gradientColor": "#e4572e"},
		{"color": "#285b4d", "colorBy": "grade"},
	}
	for _, style := range valid {
		if !validMapperStyle(style) {
			t.Errorf("validMapperStyle(%v) = false, want true", style)
		}
	}
	invalid := []map[string]any{
		{"gradientColor": "orange"},
		{"colorBy": "speed"},
		{"colorBy": true},
		{"unknown": "#285b4d"},
	}
	for _, style := range invalid {
		if validMapperStyle(style) {
			t.Errorf("validMapperStyle(%v) = true, want false", style)
		}
	}
}
