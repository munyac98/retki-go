package routes

import "testing"

func TestValidMapperStyleAcceptsGradientsAndGradeColouring(t *testing.T) {
	valid := []map[string]any{
		{"color": "#285b4d"},
		{"color": "#285b4d", "gradientColor": "#e4572e"},
		{"color": "#285b4d", "colorBy": "grade"},
		{"colorBy": "elevation", "gradientColors": []any{"#2d6a4f", "#f4f1ea"}, "gradientMode": "bands"},
		{"gradientColors": []any{"#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982"}, "gradientMode": "ribbon"},
		{"gradientColors": []any{"#5bcefa", "#f5a9b8"}, "gradientMode": "bands"},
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
		{"gradientColors": []any{"#5bcefa"}},
		{"gradientColors": []any{"#1", "#2", "#3", "#4", "#5", "#6", "#7", "#8", "#9"}},
		{"gradientColors": []any{"#5bcefa", "pink"}},
		{"gradientColors": "#5bcefa"},
		{"gradientMode": "plaid"},
		{"unknown": "#285b4d"},
	}
	for _, style := range invalid {
		if validMapperStyle(style) {
			t.Errorf("validMapperStyle(%v) = true, want false", style)
		}
	}
}
