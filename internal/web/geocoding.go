package web

import (
	"context"
	"strings"
)

func (handlers authHandlers) meetingCoordinates(ctx context.Context, address string, latitude, longitude *float64) (*float64, *float64) {
	if handlers.geocoder == nil || strings.TrimSpace(address) == "" || latitude != nil || longitude != nil {
		return latitude, longitude
	}
	coordinates, err := handlers.geocoder.Lookup(ctx, address)
	if err != nil {
		if handlers.logger != nil {
			handlers.logger.WarnContext(ctx, "meeting point geocoding failed", "error", err)
		}
		return nil, nil
	}
	return &coordinates.Latitude, &coordinates.Longitude
}

// Saved places require permanent-geocoding permission. Map display uses its own token path.
func (handlers authHandlers) meetupSearchToken() string {
	if !handlers.geocodingPermanent {
		return ""
	}
	return handlers.mapboxToken
}
