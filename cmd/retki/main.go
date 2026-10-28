package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/config"
	"github.com/munyac98/retki-go/internal/database"
	"github.com/munyac98/retki-go/internal/featureflags"
	"github.com/munyac98/retki-go/internal/geocoding"
	"github.com/munyac98/retki-go/internal/mapsettings"
	"github.com/munyac98/retki-go/internal/observability"
	"github.com/munyac98/retki-go/internal/places"
	"github.com/munyac98/retki-go/internal/ratelimit"
	"github.com/munyac98/retki-go/internal/rides"
	routelib "github.com/munyac98/retki-go/internal/routes"
	"github.com/munyac98/retki-go/internal/web"
	"go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))

	cfg, err := config.Load()
	if err != nil {
		logger.Error("configuration failed", "error", err)
		os.Exit(1)
	}
	logger = logger.With("service", "retki", "environment", cfg.Environment, "release", cfg.Release)

	shutdownTelemetry, err := observability.Setup(context.Background(), observability.Config{
		Enabled:     cfg.OTLPEndpoint != "",
		ServiceName: "retki-web",
		Version:     cfg.Release,
		Environment: cfg.Environment,
		SampleRatio: cfg.TraceSampleRatio,
		Logger:      logger,
	})
	if err != nil {
		logger.Error("telemetry configuration failed", "error", err)
		os.Exit(1)
	}
	defer func() {
		ctx, cancel := context.WithTimeout(context.Background(), cfg.TelemetryShutdown)
		defer cancel()
		if err := shutdownTelemetry(ctx); err != nil {
			logger.Warn("telemetry shutdown failed", "error", err)
		}
	}()
	metrics, err := observability.NewMetrics()
	if err != nil {
		logger.Error("application metrics configuration failed", "error", err)
		os.Exit(1)
	}

	var databasePool *pgxpool.Pool
	if cfg.DatabaseURL != "" {
		databasePool, err = database.Open(context.Background(), database.Config{
			URL:          cfg.DatabaseURL,
			MaxConns:     cfg.DatabaseMaxConns,
			MinConns:     cfg.DatabaseMinConns,
			QueryTimeout: cfg.DatabaseQueryLimit,
		})
		if err != nil {
			logger.Error("database configuration failed", "error", err)
			os.Exit(1)
		}
		defer databasePool.Close()
	} else {
		logger.Warn("database is not configured; readiness checks will fail")
	}

	var authService *auth.Service
	var rideService *rides.Service
	var routeService *routelib.Service
	var surfaceAnalyzer *routelib.SurfaceAnalyzer
	var placeService *places.Service
	var mapSettingsService *mapsettings.Service
	var rateLimits *ratelimit.Service
	if cfg.RedisURL != "" {
		rateLimits, err = ratelimit.Open(cfg.RedisURL, "retki:"+cfg.Environment)
		if err != nil {
			logger.Error("rate limit store configuration failed", "error", err)
			os.Exit(1)
		}
		pingContext, cancel := context.WithTimeout(context.Background(), cfg.RedisPingLimit)
		err = rateLimits.Ping(pingContext)
		cancel()
		if err != nil {
			logger.Error("rate limit store unavailable", "error", err)
			os.Exit(1)
		}
		defer rateLimits.Close()
	} else {
		logger.Warn("Redis is not configured; abuse-sensitive actions will be unavailable")
	}
	if databasePool != nil {
		var sender auth.Sender = auth.NewDevelopmentSender(logger)
		if cfg.ResendAPIKey != "" {
			sender = auth.NewResendSender(cfg.ResendAPIKey, cfg.EmailFrom)
		}
		authService = auth.NewService(auth.NewPostgresStore(databasePool), sender, auth.Config{
			CodeTTL:    cfg.LoginCodeTTL,
			SessionTTL: cfg.SessionTTL,
		})
		rideService = rides.NewService(rides.NewPostgresStore(databasePool))
		routingClient := &http.Client{Timeout: cfg.RoutingTimeout}
		brouterProvider := routelib.NewBRouter(cfg.BRouterURL, routingClient)
		if cfg.SurfaceURL == "" {
			surfaceAnalyzer = routelib.NewBRouterSurfaceAnalyzer(brouterProvider)
		}
		brouter := routelib.NewObservedEngine(
			"brouter",
			brouterProvider,
			metrics.RecordRoutingAttempt,
		)
		var routingEngine routelib.Engine = brouter
		if cfg.RoutingProvider == "mapbox" {
			routingEngine = routelib.NewRideTypeEngine(
				routelib.NewFallbackEngine(
					routelib.NewObservedEngine(
						"mapbox",
						routelib.NewMapbox(cfg.MapboxDirectionsURL, cfg.MapboxRoutingToken, routingClient),
						metrics.RecordRoutingAttempt,
					),
					brouter,
				),
				brouter,
			)
		}
		routeService = routelib.NewService(routelib.NewPostgresStore(databasePool), routelib.NewConcurrentEngine(routingEngine, 4))
		placeService = places.NewService(places.NewPostgresStore(databasePool))
		mapSettingsService = mapsettings.NewService(mapsettings.NewPostgresStore(databasePool))
	}

	flags, flagError := featureflags.New(featureflags.Config{
		Route3DPreviewEnabled: cfg.Route3DPreviewEnabled,
		SDKKey:                cfg.LaunchDarklySDKKey,
		InitTimeout:           cfg.FlagInitTimeout,
		Logger:                logger,
	})
	if flagError != nil {
		logger.Warn("feature flags unavailable; safe defaults are active", "error", flagError)
	} else if !flags.Configured() {
		logger.Info("feature flags are not configured; safe defaults are active")
	}
	defer func() {
		if err := flags.Close(); err != nil {
			logger.Warn("feature flag client shutdown failed", "error", err)
		}
	}()
	var coordinateGeocoder web.CoordinateGeocoder
	geocodingToken := cfg.MapboxGeocodingToken
	if geocodingToken == "" {
		geocodingToken = cfg.MapboxRoutingToken
	}
	if cfg.MapboxGeocodingPermanent && geocodingToken != "" {
		coordinateGeocoder = geocoding.NewMapbox(cfg.MapboxGeocodingURL, geocodingToken, &http.Client{Timeout: cfg.GeocodingTimeout})
	}

	if cfg.SurfaceURL != "" {
		surfaceAnalyzer = routelib.NewSurfaceAnalyzer(cfg.SurfaceURL, &http.Client{Timeout: 12 * time.Second})
	}
	applicationHandler := web.NewHandler(web.Dependencies{
		SurfaceAnalyzer:           surfaceAnalyzer,
		Logger:                    logger,
		Release:                   cfg.Release,
		Readiness:                 databasePool,
		ReadinessTimeout:          cfg.DatabasePingLimit,
		RateLimitReadinessTimeout: cfg.RedisPingLimit,
		Auth:                      authService,
		Rides:                     rideService,
		Routes:                    routeService,
		Places:                    placeService,
		MapSettings:               mapSettingsService,
		Flags:                     flags,
		RateLimits:                rateLimits,
		Metrics:                   metrics,
		MapboxPublicToken:         cfg.MapboxPublicToken,
		GeocodingPermanent:        cfg.MapboxGeocodingPermanent,
		Geocoder:                  coordinateGeocoder,
		SecureCookies:             cfg.SecureCookies || cfg.Environment == "production",
		SessionTTL:                cfg.SessionTTL,
		TrustProxyHeaders:         cfg.TrustProxyHeaders,
		Environment:               cfg.Environment,
		DevAuthBypass:             cfg.DevAuthBypass,
		RateLimitReadiness:        rateLimits,
	})
	server := &http.Server{
		Addr: cfg.HTTPAddress,
		Handler: otelhttp.NewHandler(applicationHandler, "retki.http",
			otelhttp.WithFilter(func(request *http.Request) bool {
				return request.URL.Path != "/api/health" && request.URL.Path != "/api/ready"
			}),
		),
		ReadHeaderTimeout: cfg.ReadHeaderTimeout,
		ReadTimeout:       cfg.ReadTimeout,
		WriteTimeout:      cfg.WriteTimeout,
		IdleTimeout:       cfg.IdleTimeout,
	}

	shutdownSignal, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	serverErrors := make(chan error, 1)
	go func() {
		logger.Info("http server starting", "address", cfg.HTTPAddress, "environment", cfg.Environment, "release", cfg.Release)
		serverErrors <- server.ListenAndServe()
	}()

	select {
	case err := <-serverErrors:
		if !errors.Is(err, http.ErrServerClosed) {
			logger.Error("http server stopped unexpectedly", "error", err)
			os.Exit(1)
		}
	case <-shutdownSignal.Done():
		logger.Info("http server shutting down")
	}

	shutdownContext, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
	defer cancel()
	if err := server.Shutdown(shutdownContext); err != nil {
		logger.Error("graceful shutdown failed", "error", err)
		os.Exit(1)
	}

	select {
	case err := <-serverErrors:
		if !errors.Is(err, http.ErrServerClosed) {
			logger.Error("http server shutdown failed", "error", err)
			os.Exit(1)
		}
	case <-time.After(100 * time.Millisecond):
	}

	logger.Info("http server stopped")
}
