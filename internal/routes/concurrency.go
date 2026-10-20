package routes

import "context"

// ConcurrentEngine bounds aggregate upstream work on small web instances. Busy
// requests fail promptly instead of building an unbounded queue of large routes.
type ConcurrentEngine struct {
	engine Engine
	slots  chan struct{}
}

func NewConcurrentEngine(engine Engine, limit int) *ConcurrentEngine {
	if limit < 1 {
		limit = 1
	}
	return &ConcurrentEngine{engine: engine, slots: make(chan struct{}, limit)}
}
func (engine *ConcurrentEngine) Snap(ctx context.Context, points []Point, rideType string) (SnappedRoute, error) {
	if ctx.Err() != nil {
		return SnappedRoute{}, ErrUnavailable
	}
	select {
	case engine.slots <- struct{}{}:
		defer func() { <-engine.slots }()
		return engine.engine.Snap(ctx, points, rideType)
	default:
		return SnappedRoute{}, ErrUnavailable
	}
}
