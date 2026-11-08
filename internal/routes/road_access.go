package routes

import (
	"strconv"
	"strings"
)

// Inspect tags already returned by BRouter, without another map-data request.
// Missing tags remain unknown: this rejects known problems, not certifies roads.
func unsuitableRoadTags(messages [][]string) bool {
	if len(messages) < 2 {
		return false
	}
	distanceColumn := -1
	for i, name := range messages[0] {
		if name == "Distance" {
			distanceColumn = i
		}
	}
	unknownTrailMeters := 0.
	for column, name := range messages[0] {
		if name != "WayTags" && name != "NodeTags" {
			continue
		}
		for _, row := range messages[1:] {
			if column >= len(row) {
				continue
			}
			tags := map[string]string{}
			for _, tag := range strings.Fields(row[column]) {
				if key, value, ok := strings.Cut(tag, "="); ok {
					tags[key] = value
				}
			}
			bikeAllowed := tags["bicycle"] == "yes" || tags["bicycle"] == "designated" || tags["bicycle"] == "permissive"
			switch tags["bicycle"] {
			case "no", "private", "dismount", "use_sidepath":
				return true
			}
			if !bikeAllowed {
				for _, key := range []string{"access", "vehicle"} {
					if tags[key] == "no" || tags[key] == "private" {
						return true
					}
				}
			}
			if name == "NodeTags" {
				continue
			}
			switch tags["highway"] {
			case "steps", "motorway", "motorway_link", "construction", "proposed", "abandoned":
				return true
			case "trunk", "trunk_link", "footway", "pedestrian":
				if !bikeAllowed {
					return true
				}
			case "path", "track", "bridleway":
				// A few metres of untagged connector should not discard a whole
				// ride. Long trails without surface evidence are a poor road default.
				if osmSurfaceKind(row[column]) == "unknown" && distanceColumn >= 0 && distanceColumn < len(row) {
					meters, _ := strconv.ParseFloat(row[distanceColumn], 64)
					if meters > 0 {
						unknownTrailMeters += meters
					}
					if unknownTrailMeters > 200 {
						return true
					}
				}
			}
			if wrongWayForBikes(tags) {
				return true
			}
			switch osmSurfaceKind(row[column]) {
			case "gravel", "compacted", "dirt", "unpaved":
				return true
			}
			if tags["route"] == "ferry" || tags["smoothness"] == "bad" || tags["smoothness"] == "very_bad" || tags["smoothness"] == "horrible" || tags["smoothness"] == "very_horrible" || tags["smoothness"] == "impassable" {
				return true
			}
		}
	}
	return false
}

func wrongWayForBikes(tags map[string]string) bool {
	if tags["oneway:bicycle"] == "no" {
		return false
	}
	for _, key := range []string{"cycleway", "cycleway:left", "cycleway:right", "cycleway:both"} {
		if strings.HasPrefix(tags[key], "opposite") || tags[key+":oneway"] == "no" {
			return false
		}
		if tags["reversedirection"] == "yes" && tags[key+":oneway"] == "-1" {
			return false
		}
	}
	oneway := tags["oneway"]
	if tags["oneway:bicycle"] == "-1" {
		oneway = "-1"
	}
	if tags["reversedirection"] == "yes" {
		return oneway == "yes" || oneway == "true" || oneway == "1" || (oneway == "" && tags["junction"] == "roundabout")
	}
	return oneway == "-1"
}
