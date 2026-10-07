package routes

import "context"

type RideTypeEngine struct {
	road    Engine
	offRoad Engine
}

func NewRideTypeEngine(road, offRoad Engine) *RideTypeEngine {
	return &RideTypeEngine{road: road, offRoad: offRoad}
}

func (engine *RideTypeEngine) Snap(ctx context.Context, points []Point, rideType string) (SnappedRoute, error) {
	if rideType == "road" {
		return engine.road.Snap(ctx, points, rideType)
	}
	return engine.offRoad.Snap(ctx, points, rideType)
}
