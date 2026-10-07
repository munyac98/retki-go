package observability

import (
	"context"
	"errors"
	"time"

	"github.com/munyac98/retki-go/internal/routes"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

type Metrics struct {
	rateLimitDenials metric.Int64Counter
	routingRequests  metric.Int64Counter
	routingDuration  metric.Float64Histogram
	routingWaypoints metric.Int64Histogram
}

func NewMetrics() (Metrics, error) {
	meter := otel.Meter("github.com/munyac98/retki-go")
	rateLimitDenials, err := meter.Int64Counter(
		"retki.rate_limit.denials",
		metric.WithDescription("Requests rejected by an application rate limit"),
		metric.WithUnit("{request}"),
	)
	if err != nil {
		return Metrics{}, err
	}
	routingRequests, err := meter.Int64Counter(
		"retki.routing.requests",
		metric.WithDescription("Routing provider attempts by outcome"),
		metric.WithUnit("{request}"),
	)
	if err != nil {
		return Metrics{}, err
	}
	routingDuration, err := meter.Float64Histogram(
		"retki.routing.duration",
		metric.WithDescription("Routing provider request duration"),
		metric.WithUnit("s"),
	)
	if err != nil {
		return Metrics{}, err
	}
	routingWaypoints, err := meter.Int64Histogram(
		"retki.routing.waypoints",
		metric.WithDescription("Waypoints sent per routing provider attempt"),
		metric.WithUnit("{waypoint}"),
	)
	if err != nil {
		return Metrics{}, err
	}
	return Metrics{
		rateLimitDenials: rateLimitDenials,
		routingRequests:  routingRequests,
		routingDuration:  routingDuration,
		routingWaypoints: routingWaypoints,
	}, nil
}

func (metrics Metrics) RecordRoutingAttempt(
	ctx context.Context,
	provider string,
	rideType string,
	waypointCount int,
	duration time.Duration,
	err error,
) {
	attributes := metric.WithAttributes(
		attribute.String("retki.routing.provider", provider),
		attribute.String("retki.routing.ride_type", rideType),
		attribute.String("retki.routing.outcome", routingOutcome(ctx, err)),
	)
	if metrics.routingRequests != nil {
		metrics.routingRequests.Add(ctx, 1, attributes)
	}
	if metrics.routingDuration != nil {
		metrics.routingDuration.Record(ctx, duration.Seconds(), attributes)
	}
	if metrics.routingWaypoints != nil {
		metrics.routingWaypoints.Record(ctx, int64(waypointCount), attributes)
	}
}

func routingOutcome(ctx context.Context, err error) string {
	switch {
	case err == nil:
		return "success"
	case errors.Is(ctx.Err(), context.Canceled):
		return "canceled"
	case errors.Is(ctx.Err(), context.DeadlineExceeded):
		return "timeout"
	case errors.Is(err, routes.ErrNoRoute):
		return "no_route"
	case errors.Is(err, routes.ErrUnsupported):
		return "unsupported"
	case errors.Is(err, routes.ErrUnavailable):
		return "unavailable"
	default:
		return "error"
	}
}

func (metrics Metrics) RecordRateLimitDenial(ctx context.Context, scope string) {
	if metrics.rateLimitDenials == nil {
		return
	}
	metrics.rateLimitDenials.Add(ctx, 1, metric.WithAttributes(attribute.String("retki.scope", scope)))
}
