package observability

import (
	"context"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

type Metrics struct {
	rateLimitDenials metric.Int64Counter
}

func NewMetrics() (Metrics, error) {
	counter, err := otel.Meter("github.com/munyac98/retki-go").Int64Counter(
		"retki.rate_limit.denials",
		metric.WithDescription("Requests rejected by an application rate limit"),
		metric.WithUnit("{request}"),
	)
	if err != nil {
		return Metrics{}, err
	}
	return Metrics{rateLimitDenials: counter}, nil
}

func (metrics Metrics) RecordRateLimitDenial(ctx context.Context, scope string) {
	if metrics.rateLimitDenials == nil {
		return
	}
	metrics.rateLimitDenials.Add(ctx, 1, metric.WithAttributes(attribute.String("retki.scope", scope)))
}
