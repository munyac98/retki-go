package config

import (
	"fmt"
	"net/url"
	"strings"
	"time"

	"github.com/caarlos0/env/v11"
	"github.com/munyac98/retki-go/internal/features"
	"github.com/munyac98/retki-go/internal/strava"
)

type Config struct {
	LoginEmailHourlyBudget   int            `env:"LOGIN_EMAIL_HOURLY_BUDGET" envDefault:"100"`
	LoginEmailDailyBudget    int            `env:"LOGIN_EMAIL_DAILY_BUDGET" envDefault:"500"`
	PublicBaseURL            string         `env:"PUBLIC_BASE_URL" envDefault:"https://retki.ca"`
	Features                 features.Flags `envPrefix:"FEATURE_"`
	StravaSyncWorkers        int            `env:"STRAVA_SYNC_WORKERS" envDefault:"2"`
	StravaSyncAttempts       int            `env:"STRAVA_SYNC_MAX_ATTEMPTS" envDefault:"5"`
	StravaInteractiveReserve int            `env:"STRAVA_INTERACTIVE_RESERVE" envDefault:"5"`
	StravaOverallShort       int            `env:"STRAVA_OVERALL_SHORT_LIMIT" envDefault:"200"`
	StravaOverallDay         int            `env:"STRAVA_OVERALL_DAILY_LIMIT" envDefault:"2000"`
	StravaReadShort          int            `env:"STRAVA_READ_SHORT_LIMIT" envDefault:"100"`
	StravaReadDay            int            `env:"STRAVA_READ_DAILY_LIMIT" envDefault:"1000"`

	StravaClientID           string        `env:"STRAVA_CLIENT_ID"`
	StravaClientSecret       string        `env:"STRAVA_CLIENT_SECRET"`
	StravaRedirectURL        string        `env:"STRAVA_REDIRECT_URL"`
	StravaEncryptionKey      string        `env:"STRAVA_TOKEN_ENCRYPTION_KEY"`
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
	ResendAPIKey             string        `env:"RESEND_API_KEY"`
	EmailFrom                string        `env:"EMAIL_FROM" envDefault:"sign-in@send.retki.ca"`
	LoginCodeTTL             time.Duration `env:"LOGIN_CODE_TTL" envDefault:"10m"`
	SessionTTL               time.Duration `env:"SESSION_TTL" envDefault:"720h"`
	SecureCookies            bool          `env:"SECURE_COOKIES" envDefault:"false"`
	DevAuthBypass            bool          `env:"DEV_AUTH_BYPASS" envDefault:"false"`
	MapboxPublicToken        string        `env:"MAPBOX_PUBLIC_TOKEN"`
	MapboxGeocodingPermanent bool          `env:"MAPBOX_GEOCODING_PERMANENT" envDefault:"false"`
	BRouterURL               string        `env:"BROUTER_URL" envDefault:"https://brouter.de/brouter"`
	RoutingTimeout           time.Duration `env:"ROUTING_TIMEOUT" envDefault:"10s"`
	SurfaceURL               string        `env:"SURFACE_ANALYSIS_URL"`
	OverpassURL              string        `env:"OVERPASS_URL" envDefault:"https://overpass-api.de/api/interpreter,https://overpass.private.coffee/api/interpreter"`
	// Search Box storage needs its own explicit agreement; Geocoding permission is separate.
	MapboxSearchStorageAllowed bool `env:"MAPBOX_SEARCH_STORAGE_ALLOWED" envDefault:"false"`
	// Optional server-side Search token; falls back to MAPBOX_PUBLIC_TOKEN.
	MapboxSearchToken string        `env:"MAPBOX_SEARCH_TOKEN"`
	MapboxSearchURL   string        `env:"MAPBOX_SEARCH_URL" envDefault:"https://api.mapbox.com/search/searchbox/v1"`
	WeatherURL        string        `env:"WEATHER_URL" envDefault:"https://api.open-meteo.com/v1/forecast"`
	OTLPEndpoint      string        `env:"OTEL_EXPORTER_OTLP_ENDPOINT"`
	TraceSampleRatio  float64       `env:"OTEL_TRACE_SAMPLE_RATIO" envDefault:"0.1"`
	TelemetryShutdown time.Duration `env:"OTEL_SHUTDOWN_TIMEOUT" envDefault:"5s"`
	ReadHeaderTimeout time.Duration `env:"HTTP_READ_HEADER_TIMEOUT" envDefault:"5s"`
	ReadTimeout       time.Duration `env:"HTTP_READ_TIMEOUT" envDefault:"15s"`
	WriteTimeout      time.Duration `env:"HTTP_WRITE_TIMEOUT" envDefault:"30s"`
	IdleTimeout       time.Duration `env:"HTTP_IDLE_TIMEOUT" envDefault:"60s"`
	ShutdownTimeout   time.Duration `env:"HTTP_SHUTDOWN_TIMEOUT" envDefault:"10s"`
}

func Load() (Config, error) {
	cfg, err := env.ParseAs[Config]()
	if err != nil {
		return Config{}, fmt.Errorf("parse environment: %w", err)
	}

	origin, parseErr := url.Parse(cfg.PublicBaseURL)
	if parseErr != nil || origin.Scheme != "https" || origin.Hostname() == "" || origin.User != nil || origin.RawQuery != "" || origin.ForceQuery || origin.Fragment != "" || (origin.Path != "" && origin.Path != "/") {
		return Config{}, fmt.Errorf("PUBLIC_BASE_URL must be an HTTPS origin, for example https://retki.ca")
	}
	cfg.PublicBaseURL = strings.TrimSuffix(cfg.PublicBaseURL, "/")

	if cfg.LoginEmailHourlyBudget < 1 || cfg.LoginEmailDailyBudget < 1 {
		return Config{}, fmt.Errorf("login email budgets must be positive")
	}
	if cfg.StravaSyncWorkers < 1 || cfg.StravaSyncWorkers > 8 {
		return Config{}, fmt.Errorf("STRAVA_SYNC_WORKERS must be between 1 and 8")
	}
	if cfg.StravaSyncAttempts < 1 || cfg.StravaSyncAttempts > 10 {
		return Config{}, fmt.Errorf("STRAVA_SYNC_MAX_ATTEMPTS must be between 1 and 10")
	}
	if cfg.StravaInteractiveReserve < 0 {
		return Config{}, fmt.Errorf("STRAVA_INTERACTIVE_RESERVE must not be negative")
	}
	if cfg.StravaOverallShort < 1 || cfg.StravaOverallDay < 1 || cfg.StravaReadShort < 1 || cfg.StravaReadDay < 1 {
		return Config{}, fmt.Errorf("Strava bootstrap quota limits must be positive")
	}

	if err := cfg.Strava().Validate(); err != nil {
		return Config{}, err
	}
	if cfg.Strava().Enabled() && cfg.DatabaseURL == "" {
		return Config{}, fmt.Errorf("Strava requires DATABASE_URL")
	}

	if cfg.HTTPAddress == "" {
		return Config{}, fmt.Errorf("HTTP_ADDR must not be empty")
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
	if cfg.LoginCodeTTL <= 0 || cfg.SessionTTL <= 0 {
		return Config{}, fmt.Errorf("authentication lifetimes must be positive")
	}
	if cfg.RoutingTimeout <= 0 {
		return Config{}, fmt.Errorf("routing configuration is invalid")
	}
	// Browser map tokens are embedded in HTML. Reject known secret-token prefixes.
	publicToken := strings.TrimSpace(cfg.MapboxPublicToken)
	if strings.HasPrefix(publicToken, "sk.") || strings.HasPrefix(publicToken, "sk_") {
		return Config{}, fmt.Errorf("MAPBOX_PUBLIC_TOKEN must use a public token")
	}
	if cfg.BRouterURL == "" {
		return Config{}, fmt.Errorf("BROUTER_URL must not be empty")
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

func (c Config) Strava() strava.Config {
	return strava.Config{
		ClientID:           c.StravaClientID,
		ClientSecret:       c.StravaClientSecret,
		RedirectURL:        c.StravaRedirectURL,
		EncryptionKey:      c.StravaEncryptionKey,
		Workers:            c.StravaSyncWorkers,
		MaxAttempts:        c.StravaSyncAttempts,
		InteractiveReserve: c.StravaInteractiveReserve,
		OverallShort:       c.StravaOverallShort,
		OverallDay:         c.StravaOverallDay,
		ReadShort:          c.StravaReadShort,
		ReadDay:            c.StravaReadDay,
	}
}
