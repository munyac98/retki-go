package routes

import (
	"context"
	"encoding/json"
	"strings"
)

// PreviewGeometryForRide avoids loading variant documents and annotations for
// lazy route thumbnails. Alternative stores can reuse their authorized read.
func (service *Service) PreviewGeometryForRide(ctx context.Context, userID, rideID, routeID string, admin bool) (json.RawMessage, error) {
	if strings.TrimSpace(rideID) == "" || strings.TrimSpace(routeID) == "" {
		return nil, ErrInvalidInput
	}
	if store, ok := service.store.(interface {
		PreviewGeometryForRide(context.Context, string, string, string, bool) (json.RawMessage, error)
	}); ok {
		return store.PreviewGeometryForRide(ctx, userID, rideID, routeID, admin)
	}
	route, err := service.store.GetForRide(ctx, userID, rideID, routeID, admin)
	return route.Geometry, err
}
