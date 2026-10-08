package legacyimport

import (
	"fmt"
	"math"
	"strings"
)

func validateSource(data sourceData) error {
	users := make(map[int]bool, len(data.Users))
	emails := make(map[string]int, len(data.Users))
	for _, user := range data.Users {
		email := strings.ToLower(strings.TrimSpace(user.Email))
		if email == "" {
			return fmt.Errorf("legacy user %d has no email", user.ID)
		}
		if previous, exists := emails[email]; exists {
			return fmt.Errorf("legacy users %d and %d have the same case-insensitive email %q", previous, user.ID, email)
		}
		emails[email], users[user.ID] = user.ID, true
	}

	rides := make(map[int]bool, len(data.Rides))
	slugs := make(map[string]int, len(data.Rides))
	for _, ride := range data.Rides {
		slug := strings.ToLower(strings.TrimSpace(ride.Slug))
		if previous, exists := slugs[slug]; exists {
			return fmt.Errorf("legacy rides %d and %d have the same case-insensitive slug %q", previous, ride.ID, slug)
		}
		if ride.OwnerID != nil && !users[*ride.OwnerID] {
			return fmt.Errorf("legacy ride %d references missing owner %d", ride.ID, *ride.OwnerID)
		}
		slugs[slug], rides[ride.ID] = ride.ID, true
	}
	for _, manager := range data.Managers {
		if !rides[manager.RideID] || !users[manager.UserID] {
			return fmt.Errorf("legacy manager references missing ride or user: %d/%d", manager.RideID, manager.UserID)
		}
	}
	for _, route := range data.Routes {
		if route.RideID != nil && !rides[*route.RideID] {
			return fmt.Errorf("legacy saved route %d references missing ride %d", route.ID, *route.RideID)
		}
	}
	schedules := make(map[int]bool, len(data.Schedules))
	for _, schedule := range data.Schedules {
		if !rides[schedule.RideID] {
			return fmt.Errorf("legacy schedule %d references missing ride %d", schedule.ID, schedule.RideID)
		}
		schedules[schedule.ID] = true
	}
	for _, occurrence := range data.Occurrences {
		if !schedules[occurrence.ScheduleID] {
			return fmt.Errorf("legacy occurrence %d references missing schedule %d", occurrence.ID, occurrence.ScheduleID)
		}
	}
	for _, link := range data.Links {
		if !rides[link.RideID] {
			return fmt.Errorf("legacy ride link %d references missing ride %d", link.ID, link.RideID)
		}
	}
	for _, place := range data.Places {
		if math.IsNaN(place.Latitude) || math.IsInf(place.Latitude, 0) || place.Latitude < -90 || place.Latitude > 90 ||
			math.IsNaN(place.Longitude) || math.IsInf(place.Longitude, 0) || place.Longitude < -180 || place.Longitude > 180 {
			return fmt.Errorf("legacy cycling place %d has invalid coordinates", place.ID)
		}
	}
	return nil
}
