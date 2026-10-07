package routes

import (
	"context"
	"errors"
)

type FallbackEngine struct {
	primary  Engine
	fallback Engine
}

func NewFallbackEngine(primary, fallback Engine) *FallbackEngine {
	return &FallbackEngine{primary: primary, fallback: fallback}
}

func (engine *FallbackEngine) Snap(ctx context.Context, points []Point, rideType string) (SnappedRoute, error) {
	route, err := engine.primary.Snap(ctx, points, rideType)
	if err == nil || engine.fallback == nil ||
		(!errors.Is(err, ErrUnavailable) && !errors.Is(err, ErrNoRoute) && !errors.Is(err, ErrUnsupported)) {
		return route, err
	}
	return engine.fallback.Snap(ctx, points, rideType)
}
