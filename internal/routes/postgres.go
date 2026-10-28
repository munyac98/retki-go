package routes

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{pool: pool}
}

const routeLibrarySelect = `
		SELECT routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		       routes.source_type, routes.distance_m, routes.elevation_gain_m,
		       COALESCE(routes.original_filename, ''),
		       COALESCE(routes.external_url, ''),
		       (SELECT count(*) FROM ride_dates WHERE route_id = routes.id AND deleted_at IS NULL),
		       routes.variant_count` + routeLibraryFrom

const routeLibraryFrom = `
		FROM saved_routes routes
		JOIN rides ON rides.id = routes.ride_id
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)`

func (store *PostgresStore) CountForRide(ctx context.Context, userID, rideID string, admin bool) (int, error) {
	var count int
	err := store.pool.QueryRow(ctx, `SELECT count(*)`+routeLibraryFrom, userID, rideID, admin).Scan(&count)
	return count, err
}

func (store *PostgresStore) ListForRide(ctx context.Context, userID, rideID string, admin bool) ([]SavedRoute, error) {
	return store.listRouteMetadata(ctx, userID, rideID, admin, LibraryQuery{}.Normalize(), 100, 0)
}

func (store *PostgresStore) ListLibrary(ctx context.Context, userID, rideID string, admin bool, q LibraryQuery) (LibraryPage, error) {
	q = q.Normalize()
	result, err := store.listRouteMetadata(ctx, userID, rideID, admin, q, LibraryPageSize+1, (q.Page-1)*LibraryPageSize)
	page := LibraryPage{Routes: result, Query: q, HasNext: len(result) > LibraryPageSize}
	if page.HasNext {
		page.Routes = page.Routes[:LibraryPageSize]
	}
	return page, err
}

func (store *PostgresStore) listRouteMetadata(ctx context.Context, userID, rideID string, admin bool, q LibraryQuery, limit, offset int) ([]SavedRoute, error) {
	// ORDER BY is selected from fixed SQL, never interpolated from user input.
	order := "routes.created_at DESC, routes.id DESC"
	switch q.Sort {
	case "name":
		order = "lower(routes.name), routes.id"
	case "distance":
		order = "routes.distance_m, routes.id"
	case "climbing":
		order = "routes.elevation_gain_m, routes.id"
	}
	rows, err := store.pool.Query(ctx, routeLibrarySelect+`
 AND ($4='' OR strpos(lower(routes.name),lower($4))>0)
 AND ($5='' OR routes.ride_type=$5)
 AND ($6=0 OR routes.distance_m >= $6::bigint*1000)
 AND ($7=0 OR routes.distance_m <= $7::bigint*1000)
 ORDER BY `+order+` LIMIT $8 OFFSET $9`, userID, rideID, admin, q.Search, q.Activity, q.MinKM, q.MaxKM, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanRouteMetadata(rows)
}

func scanRouteMetadata(rows pgx.Rows) ([]SavedRoute, error) {
	result := make([]SavedRoute, 0)
	for rows.Next() {
		var route SavedRoute
		if err := rows.Scan(&route.ID, &route.RideID, &route.Name, &route.RideType, &route.SourceType, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL, &route.UsageCount, &route.OptionCount); err != nil {
			return nil, err
		}
		result = append(result, route)
	}
	return result, rows.Err()
}

func (store *PostgresStore) ListMetadataByID(ctx context.Context, userID, rideID string, ids []string, admin bool) ([]SavedRoute, error) {
	if len(ids) == 0 {
		return []SavedRoute{}, nil
	}
	if len(ids) > 1000 {
		return nil, ErrInvalidInput
	}
	rows, err := store.pool.Query(ctx, routeLibrarySelect+` AND routes.id=ANY($4::uuid[]) ORDER BY lower(routes.name),routes.id LIMIT 1000`, userID, rideID, admin, ids)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanRouteMetadata(rows)
}

// Slug lookup must also work for routes beyond the first library page.
func (store *PostgresStore) ResolveReference(ctx context.Context, userID, rideID, reference string, admin bool) (SavedRoute, error) {
	suffix := ""
	if index := strings.LastIndex(reference, "-"); index >= 0 && len(reference)-index-1 == 8 {
		suffix = reference[index+1:]
	}
	rows, err := store.pool.Query(ctx, `SELECT routes.id::text FROM saved_routes routes
 JOIN rides ON rides.id=routes.ride_id
 WHERE routes.ride_id=$2 AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
 AND ($4 OR rides.owner_id=$1 OR EXISTS(SELECT 1 FROM ride_managers WHERE ride_id=rides.id AND user_id=$1))
 AND (routes.id::text=$3 OR ($5<>'' AND right(replace(routes.id::text,'-',''),8)=$5)) LIMIT 2`, userID, rideID, reference, admin, suffix)
	if err != nil {
		return SavedRoute{}, err
	}
	var ids []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			rows.Close()
			return SavedRoute{}, err
		}
		ids = append(ids, id)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return SavedRoute{}, err
	}
	if len(ids) != 1 {
		return SavedRoute{}, ErrForbidden
	}
	return store.GetForRide(ctx, userID, rideID, ids[0], admin)
}

func (store *PostgresStore) GetForRide(ctx context.Context, userID, rideID, routeID string, platformAdmin bool) (SavedRoute, error) {
	var route SavedRoute
	err := store.pool.QueryRow(ctx, `
		SELECT routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		       routes.revision, routes.source_type, routes.geometry, COALESCE(routes.waypoints, '[]'::jsonb),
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
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.Revision, &route.SourceType,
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
		    (ride_id, created_by, name, ride_type, source_type, geometry, waypoints, annotations, distance_m, elevation_gain_m, original_filename, alternatives, creation_key, creation_digest)
		SELECT rides.id, $1, $4, $5, $6, $7, $8, $9, $10, $11, $12, COALESCE($13::jsonb, '[]'::jsonb), NULLIF($14,'')::uuid, $15
		FROM rides
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
  ON CONFLICT (created_by, creation_key) DO NOTHING
		RETURNING id::text, ride_id::text, name, ride_type, revision, source_type, geometry, COALESCE(waypoints, '[]'::jsonb),
		          COALESCE(annotations, 'null'::jsonb), COALESCE(alternatives, 'null'::jsonb),
		          distance_m, elevation_gain_m, COALESCE(original_filename, ''), COALESCE(external_url, '')
	`, userID, rideID, platformAdmin, route.Name, route.RideType, route.SourceType, route.Geometry,
		route.Waypoints, route.Annotations, route.DistanceM, route.ElevationGainM, route.Filename, route.Variants, route.CreationKey, creationDigest(route)).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.Revision, &route.SourceType,
		&route.Geometry, &route.Waypoints, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		if route.CreationKey != "" {
			var existingID string
			lookupErr := store.pool.QueryRow(ctx, `SELECT id::text FROM saved_routes WHERE created_by=$1 AND ride_id=$2 AND creation_key=$3::uuid AND deleted_at IS NULL AND revision=1 AND creation_digest=$4`, userID, rideID, route.CreationKey, creationDigest(route)).Scan(&existingID)
			if lookupErr == nil {
				return store.GetForRide(ctx, userID, rideID, existingID, platformAdmin)
			}
			if _, accessErr := store.getForRideByCreationKey(ctx, userID, rideID, route.CreationKey, platformAdmin); accessErr == nil {
				return SavedRoute{}, ErrConflict
			}
		}
		return SavedRoute{}, ErrForbidden
	}
	return route, err
}

func (store *PostgresStore) UpdateDrawn(ctx context.Context, userID, rideID, routeID string, route SavedRoute, platformAdmin bool) (SavedRoute, error) {
	err := store.pool.QueryRow(ctx, `
		UPDATE saved_routes routes
		SET name = $5, ride_type = $6, source_type = 'drawn', geometry = $7, waypoints = $8, annotations = $9,
		    distance_m = $10, elevation_gain_m = $11, alternatives = COALESCE($12::jsonb, routes.alternatives), updated_at = now()
		FROM rides
		WHERE routes.id = $3 AND routes.ride_id = $2 AND rides.id = $2
		  AND routes.revision = $13 AND routes.source_type IN ('drawn','gpx') AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
		RETURNING routes.id::text, routes.ride_id::text, routes.name, routes.ride_type,
		          routes.revision, routes.source_type, routes.geometry, routes.waypoints, COALESCE(routes.annotations, 'null'::jsonb), COALESCE(routes.alternatives, 'null'::jsonb), routes.distance_m,
		          routes.elevation_gain_m, COALESCE(routes.original_filename, ''), COALESCE(routes.external_url, '')
	`, userID, rideID, routeID, platformAdmin, route.Name, route.RideType, route.Geometry,
		route.Waypoints, route.Annotations, route.DistanceM, route.ElevationGainM, route.Variants, route.Revision).Scan(
		&route.ID, &route.RideID, &route.Name, &route.RideType, &route.Revision, &route.SourceType,
		&route.Geometry, &route.Waypoints, &route.Annotations, &route.Variants, &route.DistanceM, &route.ElevationGainM, &route.Filename, &route.ExternalURL,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		if _, accessErr := store.GetForRide(ctx, userID, rideID, routeID, platformAdmin); accessErr == nil {
			return SavedRoute{}, ErrConflict
		}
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

	if err := affectedOrForbidden(tx.Exec(ctx, `
		UPDATE saved_routes routes
		SET deleted_at = now(), updated_at = now()
		FROM rides
		WHERE routes.id = $3 AND routes.ride_id = $2 AND rides.id = $2
		  AND routes.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, routeID, platformAdmin)); err != nil {
		return err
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

	if err := affectedOrForbidden(tx.Exec(ctx, `
		UPDATE ride_dates dates
		SET route_id = routes.id, inherits_schedule = false, updated_at = now()
		FROM saved_routes routes, rides
		WHERE dates.id = $3 AND dates.ride_id = $2
		  AND routes.id = $4 AND routes.ride_id = $2 AND routes.deleted_at IS NULL
		  AND rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($5 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, dateID, primaryRouteID, platformAdmin)); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `DELETE FROM ride_date_route_options WHERE ride_date_id = $1`, dateID); err != nil {
		return err
	}
	for index, routeID := range alternateRouteIDs {
		command, err := tx.Exec(ctx, `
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

// affectedOrForbidden reports ErrForbidden when a permission-scoped write matched no rows.
func affectedOrForbidden(command pgconn.CommandTag, err error) error {
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}

func creationDigest(route SavedRoute) string {
	payload, _ := json.Marshal(struct {
		Name, RideType                             string
		Geometry, Waypoints, Annotations, Variants json.RawMessage
	}{route.Name, route.RideType, route.Geometry, route.Waypoints, route.Annotations, route.Variants})
	return fmt.Sprintf("%x", sha256.Sum256(payload))
}
func (store *PostgresStore) getForRideByCreationKey(ctx context.Context, userID, rideID, key string, admin bool) (SavedRoute, error) {
	var id string
	if err := store.pool.QueryRow(ctx, `SELECT id::text FROM saved_routes WHERE created_by=$1 AND ride_id=$2 AND creation_key=$3::uuid AND deleted_at IS NULL`, userID, rideID, key).Scan(&id); err != nil {
		return SavedRoute{}, ErrForbidden
	}
	return store.GetForRide(ctx, userID, rideID, id, admin)
}
