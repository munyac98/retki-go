package routes

import (
	"context"
	"encoding/json"
	"strings"
)

// PreviewGeometry avoids loading variant documents and annotations for lazy
// route thumbnails. Alternative stores can reuse their authorized read.
func (service *Service) PreviewGeometry(ctx context.Context, userID, routeID string) (json.RawMessage, error) {
	if strings.TrimSpace(routeID) == "" {
		return nil, ErrInvalidInput
	}
	if store, ok := service.store.(interface {
		PreviewGeometry(context.Context, string, string) (json.RawMessage, error)
	}); ok {
		return store.PreviewGeometry(ctx, userID, routeID)
	}
	route, err := service.store.Get(ctx, userID, routeID)
	return route.Geometry, err
}
