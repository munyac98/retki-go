package config

import (
	"strings"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/features"
)

func TestLoadDefaults(t *testing.T) {
	t.Setenv("APP_ENV", "")
	t.Setenv("HTTP_ADDR", "")
	t.Setenv("RELEASE_SHA", "")
	t.Setenv("HTTP_READ_HEADER_TIMEOUT", "")
	t.Setenv("HTTP_READ_TIMEOUT", "")
	t.Setenv("HTTP_WRITE_TIMEOUT", "")
	t.Setenv("HTTP_IDLE_TIMEOUT", "")
	t.Setenv("HTTP_SHUTDOWN_TIMEOUT", "")

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}

	if cfg.Environment != "development" {
		t.Fatalf("Environment = %q, want development", cfg.Environment)
	}
	if cfg.HTTPAddress != ":3001" {
		t.Fatalf("HTTPAddress = %q, want :3001", cfg.HTTPAddress)
	}
	if cfg.ShutdownTimeout != 10*time.Second {
		t.Fatalf("ShutdownTimeout = %v, want 10s", cfg.ShutdownTimeout)
	}
	if cfg.DatabaseMaxConns != 10 || cfg.DatabaseMinConns != 1 {
		t.Fatalf("database connections = %d/%d, want 1/10", cfg.DatabaseMinConns, cfg.DatabaseMaxConns)
	}
	if cfg.DatabaseQueryLimit != 5*time.Second {
		t.Fatalf("DatabaseQueryLimit = %v, want 5s", cfg.DatabaseQueryLimit)
	}
}

func TestLoadRequiresDatabaseInProduction(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("DATABASE_URL", "")

	if _, err := Load(); err == nil {
		t.Fatal("Load() error = nil, want a missing database error")
	}
}

func TestLoadRequiresRedisInProduction(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("DATABASE_URL", "postgres://example.test/retki")
	t.Setenv("RESEND_API_KEY", "re_test")
	t.Setenv("REDIS_URL", "")

	if _, err := Load(); err == nil {
		t.Fatal("Load() error = nil, want a missing Redis error")
	}
}

func TestLoadRejectsInvalidTimeout(t *testing.T) {
	t.Setenv("HTTP_READ_TIMEOUT", "0s")

	if _, err := Load(); err == nil {
		t.Fatal("Load() error = nil, want an invalid timeout error")
	}
}

func TestLoadRejectsDevelopmentAuthBypassInProduction(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("DATABASE_URL", "postgres://example.test/retki")
	t.Setenv("REDIS_URL", "redis://example.test:6379")
	t.Setenv("RESEND_API_KEY", "re_test")
	t.Setenv("DEV_AUTH_BYPASS", "true")

	if _, err := Load(); err == nil {
		t.Fatal("Load() error = nil, want development auth bypass error")
	}
}

func TestSecretMapboxTokenRejectedBeforeRendering(t *testing.T) {
	t.Setenv("MAPBOX_PUBLIC_TOKEN", "sk.synthetic-secret-fixture")
	_, err := Load()
	if err == nil || strings.Contains(err.Error(), "synthetic-secret-fixture") {
		t.Fatal("a secret map token must be rejected without exposing its value")
	}
}

func TestLoadStravaRequiresCompleteConfiguration(t *testing.T) {
	t.Setenv("STRAVA_CLIENT_ID", "123")
	t.Setenv("STRAVA_CLIENT_SECRET", "")
	t.Setenv("STRAVA_REDIRECT_URL", "")
	t.Setenv("STRAVA_TOKEN_ENCRYPTION_KEY", "")
	if _, err := Load(); err == nil {
		t.Fatal("accepted a partial Strava configuration")
	}
}

func TestFeatureFlags(t *testing.T) {
	for _, test := range []struct {
		name, crits, sections, surfaces, music, memes string
		want                                          features.Flags
		invalid                                       bool
	}{
		{name: "defaults"},
		{name: "memes only", memes: "true", want: features.Flags{MemeMode: true}},
		{name: "invalid memes", memes: "enabled", invalid: true},
		{name: "music only", music: "true", want: features.Flags{MemeMusic: true}},
		{name: "invalid music", music: "enabled", invalid: true},
		{name: "surfaces only", surfaces: "true", want: features.Flags{Surfaces: true}},
		{name: "invalid surfaces", surfaces: "enabled", invalid: true},
		{name: "crits only", crits: "true", sections: "false", want: features.Flags{Crits: true}},
		{name: "sections only", crits: "false", sections: "true", want: features.Flags{Sections: true}},
		{name: "both", crits: "true", sections: "true", want: features.Flags{Crits: true, Sections: true}},
		{name: "invalid crits", crits: "tru", invalid: true},
		{name: "invalid sections", sections: "enabled", invalid: true},
	} {
		t.Run(test.name, func(t *testing.T) {
			t.Setenv("FEATURE_MEME_MODE_ENABLED", test.memes)
			t.Setenv("FEATURE_MEME_MUSIC_ENABLED", test.music)
			t.Setenv("FEATURE_SURFACES_ENABLED", test.surfaces)
			t.Setenv("FEATURE_CRITS_ENABLED", test.crits)
			t.Setenv("FEATURE_ROUTE_SECTIONS_ENABLED", test.sections)
			cfg, err := Load()
			if test.invalid {
				if err == nil {
					t.Fatal("invalid flag must reject startup")
				}
				return
			}
			if err != nil {
				t.Fatal(err)
			}
			if cfg.Features != test.want {
				t.Fatalf("features = %+v, want %+v", cfg.Features, test.want)
			}
		})
	}
}

func TestSyncConfigurationBounds(t *testing.T) {
	for _, test := range []struct{ key, value string }{
		{"STRAVA_SYNC_WORKERS", "0"}, {"STRAVA_SYNC_WORKERS", "9"},
		{"STRAVA_SYNC_MAX_ATTEMPTS", "0"}, {"STRAVA_SYNC_MAX_ATTEMPTS", "11"},
		{"STRAVA_READ_SHORT_LIMIT", "0"}, {"STRAVA_INTERACTIVE_RESERVE", "-1"},
	} {
		t.Run(test.key+test.value, func(t *testing.T) {
			t.Setenv(test.key, test.value)
			if _, err := Load(); err == nil {
				t.Fatal("invalid sync configuration accepted")
			}
		})
	}
}

func TestPublicBaseURLValidation(t *testing.T) {
	for _, origin := range []string{"http://retki.ca", "https://", "https://user:pass@retki.ca", "https://retki.ca/path", "https://retki.ca?x=1", "https://retki.ca#fragment"} {
		t.Run(origin, func(t *testing.T) {
			t.Setenv("PUBLIC_BASE_URL", origin)
			if _, err := Load(); err == nil || !strings.Contains(err.Error(), "PUBLIC_BASE_URL") {
				t.Fatalf("accepted invalid origin %q: %v", origin, err)
			}
		})
	}
	t.Setenv("PUBLIC_BASE_URL", "https://retki.ca/")
	cfg, err := Load()
	if err != nil || cfg.PublicBaseURL != "https://retki.ca" {
		t.Fatalf("origin normalization: %q, %v", cfg.PublicBaseURL, err)
	}
}

func TestLoginEmailBudgetsMustBePositive(t *testing.T) {
	for _, key := range []string{"LOGIN_EMAIL_HOURLY_BUDGET", "LOGIN_EMAIL_DAILY_BUDGET"} {
		t.Run(key, func(t *testing.T) {
			t.Setenv(key, "0")
			if _, err := Load(); err == nil || !strings.Contains(err.Error(), "email budgets") {
				t.Fatalf("invalid budget accepted: %v", err)
			}
		})
	}
}

func TestSearchBoxStorageRequiresItsOwnOptIn(t *testing.T) {
	t.Setenv("APP_ENV", "development")
	t.Setenv("MAPBOX_GEOCODING_PERMANENT", "true")
	t.Setenv("MAPBOX_SEARCH_STORAGE_ALLOWED", "false")
	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.MapboxSearchStorageAllowed {
		t.Fatal("permanent Geocoding must not implicitly allow Search Box storage")
	}
	t.Setenv("MAPBOX_SEARCH_STORAGE_ALLOWED", "true")
	cfg, err = Load()
	if err != nil {
		t.Fatal(err)
	}
	if !cfg.MapboxSearchStorageAllowed {
		t.Fatal("explicit Search Box storage permission was not read")
	}
}
