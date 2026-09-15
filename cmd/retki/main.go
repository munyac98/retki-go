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
	"github.com/munyac98/retki/internal/config"
	"github.com/munyac98/retki/internal/database"
	"github.com/munyac98/retki/internal/featureflags"
	"github.com/munyac98/retki/internal/web"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))

	cfg, err := config.Load()
	if err != nil {
		logger.Error("configuration failed", "error", err)
		os.Exit(1)
	}

	var databasePool *pgxpool.Pool
	if cfg.DatabaseURL != "" {
		databasePool, err = database.Open(context.Background(), database.Config{
			URL:      cfg.DatabaseURL,
			MaxConns: cfg.DatabaseMaxConns,
			MinConns: cfg.DatabaseMinConns,
		})
		if err != nil {
			logger.Error("database configuration failed", "error", err)
			os.Exit(1)
		}
		defer databasePool.Close()
	} else {
		logger.Warn("database is not configured; readiness checks will fail")
	}

	flags, flagError := featureflags.New(featureflags.Config{
		SDKKey:      cfg.LaunchDarklySDKKey,
		InitTimeout: cfg.FlagInitTimeout,
		Logger:      logger,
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

	server := &http.Server{
		Addr: cfg.HTTPAddress,
		Handler: web.NewHandler(web.Dependencies{
			Logger:           logger,
			Release:          cfg.Release,
			Readiness:        databasePool,
			ReadinessTimeout: cfg.DatabasePingLimit,
		}),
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
