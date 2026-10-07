package mapsettings

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type PostgresStore struct{ pool *pgxpool.Pool }

func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore { return &PostgresStore{pool: pool} }

func (store *PostgresStore) Get(ctx context.Context) (Defaults, error) {
	var defaults Defaults
	err := store.pool.QueryRow(ctx, `
		SELECT style, dimension, light_preset FROM map_defaults WHERE singleton
	`).Scan(&defaults.Style, &defaults.Dimension, &defaults.LightPreset)
	return defaults, err
}

func (store *PostgresStore) Update(ctx context.Context, input Defaults) (Defaults, error) {
	var defaults Defaults
	err := store.pool.QueryRow(ctx, `
		UPDATE map_defaults
		SET style = $1, dimension = $2, light_preset = $3, updated_at = now()
		WHERE singleton
		RETURNING style, dimension, light_preset
	`, input.Style, input.Dimension, input.LightPreset).Scan(
		&defaults.Style, &defaults.Dimension, &defaults.LightPreset,
	)
	return defaults, err
}
