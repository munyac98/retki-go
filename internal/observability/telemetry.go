package observability

import (
	"context"
	"errors"
	"log/slog"
	"sync/atomic"
	"time"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp"
	"go.opentelemetry.io/otel/propagation"
	"go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/resource"
	"go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.43.0"
)

type Config struct {
	Enabled     bool
	ServiceName string
	Version     string
	Environment string
	SampleRatio float64
	Logger      *slog.Logger
}

type Shutdown func(context.Context) error

func Setup(ctx context.Context, config Config) (Shutdown, error) {
	if !config.Enabled {
		return func(context.Context) error { return nil }, nil
	}
	logger := config.Logger
	if logger == nil {
		logger = slog.Default()
	}

	serviceResource, err := resource.New(ctx,
		resource.WithFromEnv(),
		resource.WithTelemetrySDK(),
		resource.WithAttributes(
			semconv.ServiceName(config.ServiceName),
			semconv.ServiceVersion(config.Version),
			semconv.DeploymentEnvironmentNameKey.String(config.Environment),
		),
	)
	if err != nil {
		return nil, err
	}

	traceExporter, err := otlptracehttp.New(ctx)
	if err != nil {
		return nil, err
	}
	traceProvider := trace.NewTracerProvider(
		trace.WithBatcher(traceExporter),
		trace.WithResource(serviceResource),
		trace.WithSampler(trace.ParentBased(trace.TraceIDRatioBased(config.SampleRatio))),
	)

	metricExporter, err := otlpmetrichttp.New(ctx)
	if err != nil {
		_ = traceProvider.Shutdown(ctx)
		return nil, err
	}
	meterProvider := metric.NewMeterProvider(
		metric.WithReader(metric.NewPeriodicReader(metricExporter)),
		metric.WithResource(serviceResource),
	)

	otel.SetTracerProvider(traceProvider)
	otel.SetMeterProvider(meterProvider)
	otel.SetTextMapPropagator(propagation.NewCompositeTextMapPropagator(
		propagation.TraceContext{},
		propagation.Baggage{},
	))
	otel.SetErrorHandler(&throttledErrorHandler{logger: logger})

	return func(shutdownContext context.Context) error {
		return errors.Join(
			meterProvider.Shutdown(shutdownContext),
			traceProvider.Shutdown(shutdownContext),
		)
	}, nil
}

type throttledErrorHandler struct {
	logger  *slog.Logger
	lastLog atomic.Int64
}

func (handler *throttledErrorHandler) Handle(err error) {
	now := time.Now().Unix()
	last := handler.lastLog.Load()
	if now-last < 60 || !handler.lastLog.CompareAndSwap(last, now) {
		return
	}
	handler.logger.Error("telemetry export failed", "error", err)
}
