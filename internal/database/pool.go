package database

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Config struct {
	URL          string
	MaxConns     int32
	MinConns     int32
	QueryTimeout time.Duration
	MaxConnIdle  time.Duration
	MaxConnAge   time.Duration
	HealthPeriod time.Duration
}

func Open(ctx context.Context, config Config) (*pgxpool.Pool, error) {
	poolConfig, err := pgxpool.ParseConfig(config.URL)
	if err != nil {
		return nil, fmt.Errorf("parse database configuration: %w", err)
	}

	poolConfig.MaxConns = config.MaxConns
	poolConfig.MinConns = config.MinConns
	if config.QueryTimeout > 0 {
		poolConfig.ConnConfig.RuntimeParams["statement_timeout"] = durationMilliseconds(config.QueryTimeout)
	}
	poolConfig.MaxConnIdleTime = valueOrDefault(config.MaxConnIdle, 5*time.Minute)
	poolConfig.MaxConnLifetime = valueOrDefault(config.MaxConnAge, 30*time.Minute)
	poolConfig.HealthCheckPeriod = valueOrDefault(config.HealthPeriod, 30*time.Second)

	pool, err := pgxpool.NewWithConfig(ctx, poolConfig)
	if err != nil {
		return nil, fmt.Errorf("create database pool: %w", err)
	}

	return pool, nil
}

func durationMilliseconds(value time.Duration) string {
	return fmt.Sprintf("%d", value.Milliseconds())
}

func valueOrDefault(value, fallback time.Duration) time.Duration {
	if value > 0 {
		return value
	}
	return fallback
}
