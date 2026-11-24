package routes

import (
	"context"
	"encoding/json"
	"strings"
)

// RoutePreview is the data a library thumbnail needs: the primary path and its line colour.
type RoutePreview struct {
	Geometry json.RawMessage
	// Color is the route's saved line colour, or the builder default.
	Color string
}

// PreviewGeometry avoids loading variant documents and annotations for lazy
// route thumbnails. Alternative stores can reuse their authorized read.
func (service *Service) PreviewGeometry(ctx context.Context, userID, routeID string) (RoutePreview, error) {
	if strings.TrimSpace(routeID) == "" {
		return RoutePreview{}, ErrInvalidInput
	}
	var preview RoutePreview
	if store, ok := service.store.(interface {
		PreviewGeometry(context.Context, Owner, string) (RoutePreview, error)
	}); ok {
		var err error
		if preview, err = store.PreviewGeometry(ctx, service.owner(userID), routeID); err != nil {
			return RoutePreview{}, err
		}
	} else {
		route, err := service.store.Get(ctx, service.owner(userID), routeID)
		if err != nil {
			return RoutePreview{}, err
		}
		var annotations RouteAnnotations
		_ = json.Unmarshal(route.Annotations, &annotations)
		preview.Geometry = route.Geometry
		if annotations.Appearance != nil {
			preview.Color = annotations.Appearance.Color
		}
	}
	// The colour is written into SVG markup; accept only a plain hex value.
	if !routeGuideColor.MatchString(preview.Color) {
		preview.Color = defaultRouteColor
	}
	return preview, nil
}
