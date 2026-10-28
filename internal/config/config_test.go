package config

import (
	"strings"
	"testing"
	"time"
)

func TestLoadDefaults(t *testing.T) {
	t.Setenv("APP_ENV", "")
	t.Setenv("HTTP_ADDR", "")
	t.Setenv("RELEASE_SHA", "")
	t.Setenv("RENDER_GIT_COMMIT", "")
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

func TestLoadUsesRenderCommitAsRelease(t *testing.T) {
	t.Setenv("RELEASE_SHA", "")
	t.Setenv("RENDER_GIT_COMMIT", "abc123")

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.Release != "abc123" {
		t.Fatalf("Release = %q, want abc123", cfg.Release)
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
