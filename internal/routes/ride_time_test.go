package routes

import "testing"

// Matches web/mapper/ride-plan.ts: 100 km road with 1000 m climbing is 4 h 31 min.
func TestMovingMinutesMatchesBuilderModel(t *testing.T) {
	if got := FormatDuration(MovingMinutes(100000, 1000, "road")); got != "4 h 31 min" {
		t.Fatalf("road estimate = %q, want 4 h 31 min", got)
	}
	if got := MovingMinutes(20000, 0, "gravel"); got != 60 {
		t.Fatalf("gravel estimate = %d, want 60", got)
	}
	if got := MovingMinutes(13000, 0, "unknown"); got != 30 {
		t.Fatalf("unknown ride type should use road speed, got %d", got)
	}
	if got := FormatDuration(120); got != "2 h" {
		t.Fatalf("FormatDuration(120) = %q", got)
	}
}
