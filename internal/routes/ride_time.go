package routes

import (
	"fmt"
	"math"
)

// Keep these in step with web/mapper/ride-plan.ts so the public page and the
// builder estimate the same moving time.
var (
	defaultSpeedKPH      = map[string]float64{"road": 26, "gravel": 20, "mountain_bike": 13}
	climbMinutesPer100M = map[string]float64{"road": 4, "gravel": 5, "mountain_bike": 7}
)

// MovingMinutes estimates moving time at the ride type's typical flat speed,
// plus a climbing allowance.
func MovingMinutes(distanceM, gainM int, rideType string) int {
	if !validRideType(rideType) {
		rideType = "road"
	}
	if distanceM <= 0 {
		return 0
	}
	flat := float64(distanceM) / 1000 / defaultSpeedKPH[rideType] * 60
	climbing := math.Max(0, float64(gainM)) / 100 * climbMinutesPer100M[rideType]
	return int(math.Round(flat + climbing))
}

// FormatDuration renders minutes as "45 min", "2 h" or "4 h 31 min".
func FormatDuration(minutes int) string {
	if minutes < 60 {
		return fmt.Sprintf("%d min", max(0, minutes))
	}
	if minutes%60 == 0 {
		return fmt.Sprintf("%d h", minutes/60)
	}
	return fmt.Sprintf("%d h %d min", minutes/60, minutes%60)
}
