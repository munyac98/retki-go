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
		       routes.source_type, routes.geometry, COALESCE(routes.waypoints, '[]'::jsonb),
		       COALESCE(routes.annotations, 'null'::jsonb), COALESCE(routes.alternatives, 'null'::jsonb), routes.distance_m, routes.elevation_gain_m,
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
		&route.Geometry, &route.Waypoints, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL, &route.UsageCount,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return SavedRoute{}, ErrForbidden
	}
	return route, err
}

func (store *PostgresStore) Create(ctx context.Context, userID, rideID string, route SavedRoute, platformAdmin bool) (SavedRoute, error) {
	err := store.pool.QueryRow(ctx, `
		INSERT INTO saved_routes
		    (ride_id, created_by, name, ride_type, source_type, geometry, waypoints, annotations, distance_m, elevation_gain_m, original_filename, alternatives)
		SELECT rides.id, $1, $4, $5, $6, $7, $8, $9, $10, $11, $12, COALESCE($13::jsonb, '[]'::jsonb)
		FROM rides
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		RETURNING id::text, ride_id::text, name, ride_type, source_type, geometry, COALESCE(waypoints, '[]'::jsonb),
		          COALESCE(annotations, 'null'::jsonb), COALESCE(alternatives, 'null'::jsonb),
		          distance_m, elevation_gain_m, COALESCE(original_filename, ''), COALESCE(external_url, '')
	`, userID, rideID, platformAdmin, route.Name, route.RideType, route.SourceType, route.Geometry,
		route.Waypoints, route.Annotations, route.DistanceM, route.ElevationGainM, route.Filename, route.Variants).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
		&route.Geometry, &route.Waypoints, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return SavedRoute{}, ErrForbidden
	}
	return route, err
}

func (store *PostgresStore) UpdateDrawn(ctx context.Context, userID, rideID, routeID string, route SavedRoute, platformAdmin bool) (SavedRoute, error) {
	err := store.pool.QueryRow(ctx, `
		UPDATE saved_routes routes
		SET name = $5, ride_type = $6, geometry = $7, waypoints = $8, annotations = $9,
		    distance_m = $10, elevation_gain_m = $11, alternatives = COALESCE($12::jsonb, routes.alternatives), updated_at = now()
		FROM rides
		WHERE routes.id = $3 AND routes.ride_id = $2 AND rides.id = $2
		  AND routes.source_type = 'drawn' AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
		RETURNING routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		          routes.source_type, routes.geometry, routes.waypoints, COALESCE(routes.annotations, 'null'::jsonb), COALESCE(routes.alternatives, 'null'::jsonb), routes.distance_m,
		          routes.elevation_gain_m, COALESCE(routes.original_filename, ''), COALESCE(routes.external_url, '')
	`, userID, rideID, routeID, platformAdmin, route.Name, route.RideType, route.Geometry,
		route.Waypoints, route.Annotations, route.DistanceM, route.ElevationGainM, route.Variants).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
		&route.Geometry, &route.Waypoints, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL,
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
		          routes.source_type, routes.geometry, COALESCE(routes.annotations, 'null'::jsonb), COALESCE(routes.alternatives, 'null'::jsonb), routes.distance_m, routes.elevation_gain_m,
		          COALESCE(routes.original_filename, ''), COALESCE(routes.external_url, '')
	`, userID, rideID, routeID, platformAdmin, name, rideType).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
		&route.Geometry, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return SavedRoute{}, ErrForbidden
	}
	return route, err
}

func (store *PostgresStore) UpdateGPX(ctx context.Context, userID, rideID, routeID string, route SavedRoute, platformAdmin bool) (SavedRoute, error) {
	err := store.pool.QueryRow(ctx, `
		UPDATE saved_routes routes
		SET name = $5, ride_type = $6, geometry = $7, distance_m = $8,
		    elevation_gain_m = $9, original_filename = $10, updated_at = now()
		FROM rides
		WHERE routes.id = $3 AND routes.ride_id = $2 AND rides.id = $2
		  AND routes.source_type = 'gpx' AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
		RETURNING routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		          routes.source_type, routes.geometry, COALESCE(routes.annotations, 'null'::jsonb), COALESCE(routes.alternatives, 'null'::jsonb),
		          routes.distance_m, routes.elevation_gain_m, COALESCE(routes.original_filename, ''),
		          COALESCE(routes.external_url, '')
	`, userID, rideID, routeID, platformAdmin, route.Name, route.RideType, route.Geometry,
		route.DistanceM, route.ElevationGainM, route.Filename).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
		&route.Geometry, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM,
		&route.Filename, &route.ExternalURL,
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

func (store *PostgresStore) DateOptionIDs(ctx context.Context, userID, rideID, dateID string, platformAdmin bool) ([]string, error) {
	rows, err := store.pool.Query(ctx, `
		SELECT options.route_id::text
		FROM ride_date_route_options options
		JOIN ride_dates dates ON dates.id = options.ride_date_id
		JOIN rides ON rides.id = dates.ride_id
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND dates.id = $3
		  AND rides.deleted_at IS NULL AND dates.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		ORDER BY options.sort_order
		LIMIT 5
	`, userID, rideID, dateID, platformAdmin)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]string, 0, 5)
	for rows.Next() {
		var routeID string
		if err := rows.Scan(&routeID); err != nil {
			return nil, err
		}
		result = append(result, routeID)
	}
	return result, rows.Err()
}

func (store *PostgresStore) SetDateOptions(ctx context.Context, userID, rideID, dateID, primaryRouteID string, alternateRouteIDs []string, platformAdmin bool) error {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	command, err := tx.Exec(ctx, `
		UPDATE ride_dates dates
		SET route_id = routes.id, inherits_schedule = false, updated_at = now()
		FROM saved_routes routes, rides
		WHERE dates.id = $3 AND dates.ride_id = $2
		  AND routes.id = $4 AND routes.ride_id = $2 AND routes.deleted_at IS NULL
		  AND rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($5 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, dateID, primaryRouteID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	if _, err := tx.Exec(ctx, `DELETE FROM ride_date_route_options WHERE ride_date_id = $1`, dateID); err != nil {
		return err
	}
	for index, routeID := range alternateRouteIDs {
		command, err = tx.Exec(ctx, `
			INSERT INTO ride_date_route_options (ride_date_id, route_id, sort_order)
			SELECT $1, routes.id, $3
			FROM saved_routes routes
			WHERE routes.id = $2 AND routes.ride_id = $4 AND routes.deleted_at IS NULL
		`, dateID, routeID, index+1, rideID)
		if err != nil {
			return err
		}
		if command.RowsAffected() == 0 {
			return ErrInvalidInput
		}
	}
	return tx.Commit(ctx)
}

func (store *PostgresStore) ListForPublicDate(ctx context.Context, viewerID, rideSlug, dateID string, platformAdmin bool) ([]SavedRoute, error) {
	rows, err := store.pool.Query(ctx, `
		WITH selected_date AS (
			SELECT dates.id, dates.route_id
			FROM ride_dates dates
			JOIN rides ON rides.id = dates.ride_id
			WHERE dates.id = $3 AND lower(rides.slug) = lower($2)
			  AND dates.deleted_at IS NULL AND rides.deleted_at IS NULL
			  AND (
			    (rides.visibility IN ('public', 'unlisted') AND rides.published_at IS NOT NULL)
			    OR $4 OR rides.owner_id = NULLIF($1, '')::uuid
			    OR EXISTS (SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = NULLIF($1, '')::uuid)
			  )
		), route_ids AS (
			SELECT route_id, 0 AS sort_order FROM selected_date WHERE route_id IS NOT NULL
			UNION ALL
			SELECT options.route_id, options.sort_order
			FROM selected_date JOIN ride_date_route_options options ON options.ride_date_id = selected_date.id
		)
		SELECT routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		       routes.source_type, routes.geometry, COALESCE(routes.annotations, 'null'::jsonb), COALESCE(routes.alternatives, 'null'::jsonb), routes.distance_m, routes.elevation_gain_m,
		       COALESCE(routes.original_filename, ''), COALESCE(routes.external_url, '')
		FROM route_ids
		JOIN saved_routes routes ON routes.id = route_ids.route_id
		WHERE routes.deleted_at IS NULL
		ORDER BY route_ids.sort_order
		LIMIT 6
	`, viewerID, rideSlug, dateID, platformAdmin)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]SavedRoute, 0, 6)
	for rows.Next() {
		var route SavedRoute
		if err := rows.Scan(&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType,
			&route.Geometry, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL); err != nil {
			return nil, err
		}
		result = append(result, route)
	}
	return result, rows.Err()
}

func (store *PostgresStore) GetForDownload(ctx context.Context, viewerID, rideSlug, routeID string, platformAdmin bool) (SavedRoute, error) {
	var route SavedRoute
	err := store.pool.QueryRow(ctx, `
		SELECT routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		       routes.source_type, routes.geometry, COALESCE(routes.annotations, 'null'::jsonb), COALESCE(routes.alternatives, 'null'::jsonb), routes.distance_m, routes.elevation_gain_m,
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
		&route.Geometry, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return SavedRoute{}, ErrForbidden
	}
	return route, err
}
