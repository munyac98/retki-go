package routes

import (
	"context"
	"time"
)

type SnapObserver func(context.Context, string, string, int, time.Duration, error)

type ObservedEngine struct {
	provider string
	engine   Engine
	observe  SnapObserver
}

func NewObservedEngine(provider string, engine Engine, observe SnapObserver) *ObservedEngine {
	return &ObservedEngine{provider: provider, engine: engine, observe: observe}
}

func (engine *ObservedEngine) Snap(ctx context.Context, points []Point, rideType string) (SnappedRoute, error) {
	started := time.Now()
	route, err := engine.engine.Snap(ctx, points, rideType)
	if engine.observe != nil {
		engine.observe(ctx, engine.provider, rideType, len(points), time.Since(started), err)
	}
	return route, err
}
