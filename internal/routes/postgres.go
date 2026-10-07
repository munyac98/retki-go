package routes

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{pool: pool}
}

func (store *PostgresStore) ListForRide(ctx context.Context, userID, rideID string, platformAdmin bool) ([]SavedRoute, error) {
	rows, err := store.pool.Query(ctx, `
		SELECT routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		       routes.source_type, routes.distance_m, routes.elevation_gain_m,
		       COALESCE(routes.original_filename, ''),
		       COALESCE(routes.external_url, ''),
		       (SELECT count(*) FROM ride_dates WHERE route_id = routes.id AND deleted_at IS NULL)
		FROM saved_routes routes
		JOIN rides ON rides.id = routes.ride_id
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		ORDER BY lower(routes.name), routes.id
		LIMIT 100
	`, userID, rideID, platformAdmin)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]SavedRoute, 0)
	for rows.Next() {
		var route SavedRoute
		if err := rows.Scan(&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
			&route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL, &route.UsageCount); err != nil {
			return nil, err
		}
		result = append(result, route)
	}
	return result, rows.Err()
}

func (store *PostgresStore) GetForRide(ctx context.Context, userID, rideID, routeID string, platformAdmin bool) (SavedRoute, error) {
	var route SavedRoute
	err := store.pool.QueryRow(ctx, `
		SELECT routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		       routes.source_type, routes.geometry, routes.distance_m, routes.elevation_gain_m,
		       COALESCE(routes.original_filename, ''),
		       COALESCE(routes.external_url, ''),
		       (SELECT count(*) FROM ride_dates WHERE route_id = routes.id AND deleted_at IS NULL)
		FROM saved_routes routes
		JOIN rides ON rides.id = routes.ride_id
		WHERE rides.id = $2 AND routes.id = $3
		  AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, routeID, platformAdmin).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
		&route.Geometry, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL, &route.UsageCount,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return SavedRoute{}, ErrForbidden
	}
	return route, err
}

func (store *PostgresStore) Create(ctx context.Context, userID, rideID string, route SavedRoute, platformAdmin bool) (SavedRoute, error) {
	err := store.pool.QueryRow(ctx, `
		INSERT INTO saved_routes
		    (ride_id, created_by, name, ride_type, source_type, geometry, distance_m, elevation_gain_m, original_filename)
		SELECT rides.id, $1, $4, $5, $6, $7, $8, $9, $10
		FROM rides
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		RETURNING id::text, ride_id::text, name, ride_type, source_type, geometry,
		          distance_m, elevation_gain_m, COALESCE(original_filename, ''), COALESCE(external_url, '')
	`, userID, rideID, platformAdmin, route.Name, route.RideType, route.SourceType, route.Geometry,
		route.DistanceM, route.ElevationGainM, route.Filename).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
		&route.Geometry, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return SavedRoute{}, ErrForbidden
	}
	return route, err
}

func (store *PostgresStore) Update(ctx context.Context, userID, rideID, routeID, name, rideType string, platformAdmin bool) (SavedRoute, error) {
	var route SavedRoute
	err := store.pool.QueryRow(ctx, `
		UPDATE saved_routes routes
		SET name = $5, ride_type = $6, updated_at = now()
		FROM rides
		WHERE routes.id = $3 AND routes.ride_id = $2 AND rides.id = $2
		  AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
		RETURNING routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		          routes.source_type, routes.geometry, routes.distance_m, routes.elevation_gain_m,
		          COALESCE(routes.original_filename, ''), COALESCE(routes.external_url, '')
	`, userID, rideID, routeID, platformAdmin, name, rideType).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
		&route.Geometry, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return SavedRoute{}, ErrForbidden
	}
	return route, err
}

func (store *PostgresStore) Archive(ctx context.Context, userID, rideID, routeID string, platformAdmin bool) error {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	command, err := tx.Exec(ctx, `
		UPDATE saved_routes routes
		SET deleted_at = now(), updated_at = now()
		FROM rides
		WHERE routes.id = $3 AND routes.ride_id = $2 AND rides.id = $2
		  AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, routeID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	if _, err := tx.Exec(ctx, `
		UPDATE ride_dates SET route_id = NULL, updated_at = now() WHERE route_id = $1
	`, routeID); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `
		UPDATE ride_schedules SET route_id = NULL, updated_at = now() WHERE route_id = $1
	`, routeID); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (store *PostgresStore) AttachToDate(ctx context.Context, userID, rideID, dateID, routeID string, platformAdmin bool) error {
	command, err := store.pool.Exec(ctx, `
		UPDATE ride_dates dates
		SET route_id = routes.id, inherits_schedule = false, updated_at = now()
		FROM saved_routes routes, rides
		WHERE dates.id = $3 AND dates.ride_id = $2
		  AND routes.id = $4 AND routes.ride_id = $2 AND routes.deleted_at IS NULL
		  AND rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($5 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, dateID, routeID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}

func (store *PostgresStore) GetForDownload(ctx context.Context, viewerID, rideSlug, routeID string, platformAdmin bool) (SavedRoute, error) {
	var route SavedRoute
	err := store.pool.QueryRow(ctx, `
		SELECT routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		       routes.source_type, routes.geometry, routes.distance_m, routes.elevation_gain_m,
		       COALESCE(routes.original_filename, ''), COALESCE(routes.external_url, '')
		FROM saved_routes routes
		JOIN rides ON rides.id = routes.ride_id
		WHERE lower(rides.slug) = lower($2) AND routes.id = $3
		  AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND (
		    (rides.visibility IN ('public', 'unlisted') AND rides.published_at IS NOT NULL)
		    OR $4
		    OR rides.owner_id = NULLIF($1, '')::uuid
		    OR EXISTS (SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = NULLIF($1, '')::uuid)
		  )
	`, viewerID, rideSlug, routeID, platformAdmin).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
		&route.Geometry, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return SavedRoute{}, ErrForbidden
	}
	return route, err
}
