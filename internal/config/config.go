package config

import (
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/caarlos0/env/v11"
)

type Config struct {
	Environment              string        `env:"APP_ENV" envDefault:"development"`
	HTTPAddress              string        `env:"HTTP_ADDR" envDefault:":3001"`
	Release                  string        `env:"RELEASE_SHA" envDefault:"local"`
	DatabaseURL              string        `env:"DATABASE_URL"`
	DatabaseMaxConns         int32         `env:"DATABASE_MAX_CONNS" envDefault:"10"`
	DatabaseMinConns         int32         `env:"DATABASE_MIN_CONNS" envDefault:"1"`
	DatabaseQueryLimit       time.Duration `env:"DATABASE_QUERY_TIMEOUT" envDefault:"5s"`
	DatabasePingLimit        time.Duration `env:"DATABASE_PING_TIMEOUT" envDefault:"2s"`
	RedisURL                 string        `env:"REDIS_URL"`
	RedisPingLimit           time.Duration `env:"REDIS_PING_TIMEOUT" envDefault:"1s"`
	TrustProxyHeaders        bool          `env:"TRUST_PROXY_HEADERS" envDefault:"false"`
	Route3DPreviewEnabled    bool          `env:"ROUTE_3D_PREVIEW_ENABLED" envDefault:"false"`
	LaunchDarklySDKKey       string        `env:"LAUNCHDARKLY_SDK_KEY"`
	FlagInitTimeout          time.Duration `env:"FEATURE_FLAG_INIT_TIMEOUT" envDefault:"5s"`
	ResendAPIKey             string        `env:"RESEND_API_KEY"`
	EmailFrom                string        `env:"EMAIL_FROM" envDefault:"sign-in@send.retki.ca"`
	LoginCodeTTL             time.Duration `env:"LOGIN_CODE_TTL" envDefault:"10m"`
	SessionTTL               time.Duration `env:"SESSION_TTL" envDefault:"720h"`
	SecureCookies            bool          `env:"SECURE_COOKIES" envDefault:"false"`
	DevAuthBypass            bool          `env:"DEV_AUTH_BYPASS" envDefault:"false"`
	MapboxPublicToken        string        `env:"MAPBOX_PUBLIC_TOKEN"`
	MapboxRoutingToken       string        `env:"MAPBOX_ROUTING_TOKEN"`
	MapboxGeocodingPermanent bool          `env:"MAPBOX_GEOCODING_PERMANENT" envDefault:"false"`
	MapboxGeocodingToken     string        `env:"MAPBOX_GEOCODING_TOKEN"`
	MapboxDirectionsURL      string        `env:"MAPBOX_DIRECTIONS_URL" envDefault:"https://api.mapbox.com/directions/v5/mapbox"`
	MapboxGeocodingURL       string        `env:"MAPBOX_GEOCODING_URL" envDefault:"https://api.mapbox.com/search/geocode/v6/forward"`
	GeocodingTimeout         time.Duration `env:"GEOCODING_TIMEOUT" envDefault:"3s"`
	RoutingProvider          string        `env:"ROUTING_PROVIDER" envDefault:"brouter"`
	BRouterURL               string        `env:"BROUTER_URL" envDefault:"https://brouter.de/brouter"`
	RoutingTimeout           time.Duration `env:"ROUTING_TIMEOUT" envDefault:"10s"`
	SurfaceURL               string        `env:"SURFACE_ANALYSIS_URL"`
	OTLPEndpoint             string        `env:"OTEL_EXPORTER_OTLP_ENDPOINT"`
	TraceSampleRatio         float64       `env:"OTEL_TRACE_SAMPLE_RATIO" envDefault:"0.1"`
	TelemetryShutdown        time.Duration `env:"OTEL_SHUTDOWN_TIMEOUT" envDefault:"5s"`
	ReadHeaderTimeout        time.Duration `env:"HTTP_READ_HEADER_TIMEOUT" envDefault:"5s"`
	ReadTimeout              time.Duration `env:"HTTP_READ_TIMEOUT" envDefault:"15s"`
	WriteTimeout             time.Duration `env:"HTTP_WRITE_TIMEOUT" envDefault:"30s"`
	IdleTimeout              time.Duration `env:"HTTP_IDLE_TIMEOUT" envDefault:"60s"`
	ShutdownTimeout          time.Duration `env:"HTTP_SHUTDOWN_TIMEOUT" envDefault:"10s"`
}

func Load() (Config, error) {
	cfg, err := env.ParseAs[Config]()
	if err != nil {
		return Config{}, fmt.Errorf("parse environment: %w", err)
	}

	if cfg.HTTPAddress == "" {
		return Config{}, fmt.Errorf("HTTP_ADDR must not be empty")
	}
	if cfg.Release == "local" {
		if renderCommit := os.Getenv("RENDER_GIT_COMMIT"); renderCommit != "" {
			cfg.Release = renderCommit
		}
	}
	if cfg.Environment == "production" && cfg.DatabaseURL == "" {
		return Config{}, fmt.Errorf("DATABASE_URL is required in production")
	}
	if cfg.DatabaseMaxConns < 1 || cfg.DatabaseMinConns < 0 || cfg.DatabaseMinConns > cfg.DatabaseMaxConns {
		return Config{}, fmt.Errorf("database connection limits are invalid")
	}
	if cfg.DatabaseQueryLimit <= 0 || cfg.DatabasePingLimit <= 0 {
		return Config{}, fmt.Errorf("database timeouts must be positive")
	}
	if cfg.RedisPingLimit <= 0 {
		return Config{}, fmt.Errorf("REDIS_PING_TIMEOUT must be positive")
	}
	if cfg.Environment == "production" && cfg.RedisURL == "" {
		return Config{}, fmt.Errorf("REDIS_URL is required in production")
	}
	if cfg.FlagInitTimeout <= 0 {
		return Config{}, fmt.Errorf("FEATURE_FLAG_INIT_TIMEOUT must be positive")
	}
	if cfg.LoginCodeTTL <= 0 || cfg.SessionTTL <= 0 {
		return Config{}, fmt.Errorf("authentication lifetimes must be positive")
	}
	if cfg.RoutingTimeout <= 0 || (cfg.RoutingProvider != "brouter" && cfg.RoutingProvider != "mapbox") {
		return Config{}, fmt.Errorf("routing configuration is invalid")
	}
	// Browser map tokens are embedded in HTML. Reject known secret-token prefixes.
	publicToken := strings.TrimSpace(cfg.MapboxPublicToken)
	if strings.HasPrefix(publicToken, "sk.") || strings.HasPrefix(publicToken, "sk_") {
		return Config{}, fmt.Errorf("MAPBOX_PUBLIC_TOKEN must use a public token")
	}
	if cfg.GeocodingTimeout <= 0 || cfg.MapboxGeocodingURL == "" {
		return Config{}, fmt.Errorf("geocoding configuration is invalid")
	}
	if cfg.BRouterURL == "" {
		return Config{}, fmt.Errorf("BROUTER_URL must not be empty")
	}
	if cfg.RoutingProvider == "mapbox" && (cfg.MapboxDirectionsURL == "" || cfg.MapboxRoutingToken == "") {
		return Config{}, fmt.Errorf("MAPBOX_ROUTING_TOKEN and MAPBOX_DIRECTIONS_URL are required for Mapbox routing")
	}
	if cfg.Environment == "production" && cfg.ResendAPIKey == "" {
		return Config{}, fmt.Errorf("RESEND_API_KEY is required in production")
	}
	if cfg.Environment == "production" && cfg.DevAuthBypass {
		return Config{}, fmt.Errorf("DEV_AUTH_BYPASS must be disabled in production")
	}
	if cfg.TraceSampleRatio < 0 || cfg.TraceSampleRatio > 1 {
		return Config{}, fmt.Errorf("OTEL_TRACE_SAMPLE_RATIO must be between 0 and 1")
	}
	if cfg.TelemetryShutdown <= 0 {
		return Config{}, fmt.Errorf("OTEL_SHUTDOWN_TIMEOUT must be positive")
	}
	if cfg.ReadHeaderTimeout <= 0 || cfg.ReadTimeout <= 0 || cfg.WriteTimeout <= 0 || cfg.IdleTimeout <= 0 || cfg.ShutdownTimeout <= 0 {
		return Config{}, fmt.Errorf("HTTP timeouts must be positive")
	}

	return cfg, nil
}
