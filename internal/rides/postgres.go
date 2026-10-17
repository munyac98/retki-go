package rides

import (
	"context"
	"errors"
	"time"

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

func (store *PostgresStore) ListForUser(ctx context.Context, userID string, platformAdmin bool) ([]Ride, error) {
	rows, err := store.pool.Query(ctx, `
		SELECT rides.id::text, rides.name, rides.slug, rides.city, rides.description,
		       rides.visibility, rides.published_at IS NOT NULL, rides.owner_id = $1
		FROM rides
		LEFT JOIN ride_managers
		  ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.deleted_at IS NULL
		  AND ($2 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		ORDER BY rides.updated_at DESC, rides.id
		LIMIT 200
	`, userID, platformAdmin)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]Ride, 0)
	for rows.Next() {
		var ride Ride
		if err := rows.Scan(&ride.ID, &ride.Name, &ride.Slug, &ride.City, &ride.Description, &ride.Visibility, &ride.Published, &ride.Owner); err != nil {
			return nil, err
		}
		result = append(result, ride)
	}
	return result, rows.Err()
}

func (store *PostgresStore) Create(ctx context.Context, userID, rideSlug string, input CreateInput) (Ride, error) {
	var ride Ride
	err := store.pool.QueryRow(ctx, `
		INSERT INTO rides (owner_id, name, slug, city, description, visibility, published_at)
		VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $6 = 'private' THEN NULL ELSE now() END)
		RETURNING id::text, name, slug, city, description, visibility,
		          published_at IS NOT NULL, true
	`, userID, input.Name, rideSlug, input.City, input.Description, input.Visibility).Scan(
		&ride.ID, &ride.Name, &ride.Slug, &ride.City, &ride.Description, &ride.Visibility, &ride.Published, &ride.Owner,
	)
	var pgError *pgconn.PgError
	if errors.As(err, &pgError) && pgError.Code == "23505" {
		return Ride{}, ErrSlugCollision
	}
	return ride, err
}

func (store *PostgresStore) ListPublic(ctx context.Context, filter PublicFilter) ([]PublicRide, error) {
	if err := store.refreshScheduleHorizon(ctx); err != nil {
		return nil, err
	}
	latitude, longitude := 0.0, 0.0
	hasOrigin := filter.Latitude != nil && filter.Longitude != nil
	if hasOrigin {
		latitude, longitude = *filter.Latitude, *filter.Longitude
	}
	rows, err := store.pool.Query(ctx, `
		SELECT rides.id::text, rides.name, rides.slug, rides.city, rides.description,
		       rides.tags, COALESCE(rides.image_url, ''), rides.units, rides.visibility,
		       COALESCE(next_date.id::text, ''), COALESCE(next_date.route_id::text, ''),
		       COALESCE(next_date.ride_date::text, ''), COALESCE(next_date.name, ''),
		       COALESCE(to_char(next_date.start_time, 'HH24:MI'), ''),
		       COALESCE(next_date.timezone, ''), COALESCE(next_date.status, ''),
		       COALESCE(next_date.meetup_name, ''), COALESCE(next_date.meetup_address, ''),
		       next_date.meetup_latitude, next_date.meetup_longitude,
		       COALESCE(next_date.ride_types, ARRAY['road']::text[]), COALESCE(next_date.drop_policy, 'regroup'),
		       next_date.pace_kmh, next_date.distance_km, next_date.elevation_m,
		       COALESCE(next_date.notes, '')
		FROM rides
		LEFT JOIN LATERAL (
			SELECT matched.*
			FROM (
				SELECT dates.*,
				       CASE WHEN $13 AND dates.meetup_latitude IS NOT NULL THEN
				         earth_distance(
				           ll_to_earth(dates.meetup_latitude, dates.meetup_longitude),
				           ll_to_earth($10, $11)
				         ) / 1000.0
				       END AS proximity_km
				FROM ride_dates dates
				WHERE dates.ride_id = rides.id
				  AND dates.deleted_at IS NULL
				  AND dates.status = 'scheduled'
				  AND dates.ride_date >= CURRENT_DATE
				  AND (NOT $13 OR (
				    dates.meetup_latitude IS NOT NULL
				    AND dates.meetup_longitude IS NOT NULL
				    AND ll_to_earth(dates.meetup_latitude, dates.meetup_longitude)
				      <@ earth_box(ll_to_earth($10, $11), $12 * 1000)
				  ))
				  AND (cardinality($4::text[]) = 0 OR dates.ride_types && $4::text[])
				  AND (cardinality($5::smallint[]) = 0 OR EXTRACT(DOW FROM dates.ride_date)::smallint = ANY($5::smallint[]))
				  AND (cardinality($6::text[]) = 0
				    OR ('social' = ANY($6::text[]) AND dates.pace_kmh < 22)
				    OR ('steady' = ANY($6::text[]) AND dates.pace_kmh >= 22 AND dates.pace_kmh <= 28)
				    OR ('fast' = ANY($6::text[]) AND dates.pace_kmh > 28))
				  AND (cardinality($7::text[]) = 0
				    OR ('short' = ANY($7::text[]) AND dates.distance_km <= 30)
				    OR ('medium' = ANY($7::text[]) AND dates.distance_km > 30 AND dates.distance_km <= 60)
				    OR ('long' = ANY($7::text[]) AND dates.distance_km > 60))
				  AND (cardinality($8::text[]) = 0 OR dates.drop_policy = ANY($8::text[]))
				  AND (cardinality($9::text[]) = 0
				    OR ('early_morning' = ANY($9::text[]) AND dates.start_time < '08:00'::time)
				    OR ('morning' = ANY($9::text[]) AND dates.start_time >= '08:00'::time AND dates.start_time < '12:00'::time)
				    OR ('afternoon' = ANY($9::text[]) AND dates.start_time >= '12:00'::time AND dates.start_time < '17:00'::time)
				    OR ('evening' = ANY($9::text[]) AND dates.start_time >= '17:00'::time))
			) matched
			WHERE NOT $13 OR matched.proximity_km <= $12
			ORDER BY matched.ride_date, matched.start_time, matched.id
			LIMIT 1
		) next_date ON true
		WHERE rides.visibility = 'public' AND rides.published_at IS NOT NULL AND rides.deleted_at IS NULL
		  AND ($1 = '' OR (rides.name || ' ' || rides.city || ' ' || rides.description || ' ' || array_to_string(rides.tags, ' ')) ILIKE '%' || $1 || '%')
		  AND ($13 OR $2 = '' OR rides.city ILIKE '%' || $2 || '%' OR next_date.meetup_address ILIKE '%' || $2 || '%')
		  AND next_date.id IS NOT NULL
		ORDER BY CASE WHEN $13 THEN next_date.proximity_km END NULLS LAST, lower(rides.name), rides.id
		LIMIT $3
		OFFSET $14
	`, filter.Query, filter.Near, filter.Limit, filter.RideTypes, filter.Days, filter.Paces,
		filter.Distances, filter.DropPolicies, filter.TimeWindows, latitude, longitude, filter.RadiusKM,
		hasOrigin, filter.Offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]PublicRide, 0)
	for rows.Next() {
		var ride PublicRide
		var nextDate RideDate
		var dateValue string
		if err := rows.Scan(&ride.ID, &ride.Name, &ride.Slug, &ride.City, &ride.Description,
			&ride.Tags, &ride.ImageURL, &ride.Units, &ride.Visibility,
			&nextDate.ID, &nextDate.RouteID, &dateValue, &nextDate.Name, &nextDate.StartTime,
			&nextDate.Timezone, &nextDate.Status, &nextDate.MeetupName, &nextDate.MeetupAddress,
			&nextDate.MeetupLatitude, &nextDate.MeetupLongitude, &nextDate.RideTypes, &nextDate.DropPolicy,
			&nextDate.PaceKMH, &nextDate.DistanceKM, &nextDate.ElevationM, &nextDate.Notes); err != nil {
			return nil, err
		}
		if dateValue != "" {
			nextDate.RideID = ride.ID
			nextDate.Date, err = time.Parse("2006-01-02", dateValue)
			if err != nil {
				return nil, err
			}
			ride.Dates = []RideDate{nextDate}
		}
		result = append(result, ride)
	}
	return result, rows.Err()
}

func (store *PostgresStore) HasCompleteUpcomingDate(ctx context.Context, rideID string) (bool, error) {
	var complete bool
	err := store.pool.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM ride_dates
			WHERE ride_id = $1
			  AND deleted_at IS NULL
			  AND status = 'scheduled'
			  AND ride_date >= CURRENT_DATE
			  AND start_time IS NOT NULL
			  AND (NULLIF(btrim(meetup_name), '') IS NOT NULL OR NULLIF(btrim(meetup_address), '') IS NOT NULL)
		)
	`, rideID).Scan(&complete)
	return complete, err
}

func (store *PostgresStore) GetPublicBySlug(ctx context.Context, rideSlug, viewerID string, platformAdmin bool, options ...PublicDateQuery) (PublicRide, error) {
	if err := store.refreshScheduleHorizon(ctx); err != nil {
		return PublicRide{}, err
	}
	var ride PublicRide
	err := store.pool.QueryRow(ctx, `
		SELECT rides.id::text, rides.name, rides.slug, rides.city, rides.description,
		       rides.tags, COALESCE(rides.image_url, ''), rides.units, rides.visibility
		FROM rides
		WHERE lower(rides.slug) = lower($1) AND rides.deleted_at IS NULL
		  AND (
		    (rides.visibility IN ('public', 'unlisted') AND rides.published_at IS NOT NULL)
		    OR $3
		    OR rides.owner_id = NULLIF($2, '')::uuid
		    OR EXISTS (SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = NULLIF($2, '')::uuid)
		  )
	`, rideSlug, viewerID, platformAdmin).Scan(
		&ride.ID, &ride.Name, &ride.Slug, &ride.City, &ride.Description,
		&ride.Tags, &ride.ImageURL, &ride.Units, &ride.Visibility,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return PublicRide{}, ErrForbidden
	}
	if err != nil {
		return PublicRide{}, err
	}

	if len(options) == 1 {
		if err := store.loadPublicDatePage(ctx, &ride, options[0]); err != nil {
			return PublicRide{}, err
		}
		ride.Links, err = store.listPublicLinks(ctx, ride.ID)
		return ride, err
	}

	rows, err := store.pool.Query(ctx, `
		SELECT dates.id::text, dates.ride_id::text, COALESCE(dates.route_id::text, ''), dates.ride_date, dates.name,
		       to_char(dates.start_time, 'HH24:MI'), dates.timezone, dates.status,
		       dates.meetup_name, dates.meetup_address, dates.meetup_latitude, dates.meetup_longitude,
		       dates.ride_types, dates.drop_policy, dates.pace_kmh, dates.distance_km, dates.elevation_m, dates.notes
		FROM ride_dates dates
		WHERE dates.ride_id = $1 AND dates.deleted_at IS NULL
		  AND dates.ride_date >= CURRENT_DATE - 30
		ORDER BY dates.ride_date, dates.start_time, dates.id
		LIMIT 100
	`, ride.ID)
	if err != nil {
		return PublicRide{}, err
	}
	defer rows.Close()
	for rows.Next() {
		var date RideDate
		if err := scanRideDate(rows, &date); err != nil {
			return PublicRide{}, err
		}
		ride.Dates = append(ride.Dates, date)
	}
	if err := rows.Err(); err != nil {
		return PublicRide{}, err
	}
	ride.Links, err = store.listPublicLinks(ctx, ride.ID)
	return ride, err
}

func (store *PostgresStore) ListPublicDates(ctx context.Context, start, end time.Time, limit int) ([]RideDate, error) {
	if err := store.refreshScheduleHorizon(ctx); err != nil {
		return nil, err
	}
	rows, err := store.pool.Query(ctx, `
		SELECT dates.id::text, dates.ride_id::text, rides.slug, rides.name,
		       COALESCE(dates.route_id::text, ''), dates.ride_date,
		       dates.name, to_char(dates.start_time, 'HH24:MI'), dates.timezone, dates.status,
		       dates.meetup_name, dates.meetup_address, dates.meetup_latitude, dates.meetup_longitude,
		       dates.ride_types, dates.drop_policy, dates.pace_kmh, dates.distance_km, dates.elevation_m, dates.notes
		FROM ride_dates dates
		JOIN rides ON rides.id = dates.ride_id
		WHERE dates.ride_date >= $1::date AND dates.ride_date < $2::date
		  AND dates.status = 'scheduled' AND dates.deleted_at IS NULL
		  AND rides.visibility = 'public' AND rides.published_at IS NOT NULL AND rides.deleted_at IS NULL
		ORDER BY dates.ride_date, dates.start_time, dates.id
		LIMIT $3
	`, start, end, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]RideDate, 0)
	for rows.Next() {
		var date RideDate
		if err := rows.Scan(&date.ID, &date.RideID, &date.RideSlug, &date.GroupName, &date.RouteID, &date.Date,
			&date.Name, &date.StartTime, &date.Timezone, &date.Status, &date.MeetupName, &date.MeetupAddress,
			&date.MeetupLatitude, &date.MeetupLongitude, &date.RideTypes, &date.DropPolicy, &date.PaceKMH,
			&date.DistanceKM, &date.ElevationM, &date.Notes); err != nil {
			return nil, err
		}
		result = append(result, date)
	}
	return result, rows.Err()
}

type rideDateScanner interface {
	Scan(...any) error
}

func scanRideDate(row rideDateScanner, date *RideDate) error {
	return row.Scan(&date.ID, &date.RideID, &date.RouteID, &date.Date, &date.Name, &date.StartTime, &date.Timezone,
		&date.Status, &date.MeetupName, &date.MeetupAddress, &date.MeetupLatitude, &date.MeetupLongitude,
		&date.RideTypes, &date.DropPolicy, &date.PaceKMH, &date.DistanceKM, &date.ElevationM, &date.Notes)
}

func (store *PostgresStore) GetForUser(ctx context.Context, userID, rideID string, platformAdmin bool) (Ride, error) {
	var ride Ride
	err := store.pool.QueryRow(ctx, `
		SELECT rides.id::text, rides.name, rides.slug, rides.city, rides.description,
		       rides.visibility, rides.published_at IS NOT NULL, rides.owner_id = $1
		FROM rides
		LEFT JOIN ride_managers
		  ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE (rides.id = CASE WHEN $2 ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN $2::uuid ELSE NULL END
		       OR rides.slug = $2)
		  AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
	`, userID, rideID, platformAdmin).Scan(
		&ride.ID, &ride.Name, &ride.Slug, &ride.City, &ride.Description, &ride.Visibility, &ride.Published, &ride.Owner,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Ride{}, ErrForbidden
	}
	return ride, err
}

func (store *PostgresStore) Update(ctx context.Context, userID, rideID string, input CreateInput, platformAdmin bool) (Ride, error) {
	var ride Ride
	err := store.pool.QueryRow(ctx, `
		UPDATE rides
		SET name = $4, city = $5, description = $6, visibility = $7,
		    published_at = CASE
		      WHEN $7 = 'private' THEN NULL
		      ELSE COALESCE(published_at, now())
		    END,
		    updated_at = now()
		WHERE id = $2 AND deleted_at IS NULL
		  AND ($3 OR owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
		RETURNING id::text, name, slug, city, description, visibility,
		          published_at IS NOT NULL, owner_id = $1
	`, userID, rideID, platformAdmin, input.Name, input.City, input.Description, input.Visibility).Scan(
		&ride.ID, &ride.Name, &ride.Slug, &ride.City, &ride.Description, &ride.Visibility, &ride.Published, &ride.Owner,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Ride{}, ErrForbidden
	}
	return ride, err
}

func (store *PostgresStore) Archive(ctx context.Context, userID, rideID string, platformAdmin bool) error {
	command, err := store.pool.Exec(ctx, `
		UPDATE rides
		SET deleted_at = now(), published_at = NULL, updated_at = now()
		WHERE id = $2 AND deleted_at IS NULL AND ($3 OR owner_id = $1)
	`, userID, rideID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}

func (store *PostgresStore) AccessForUser(ctx context.Context, requesterID, rideID string, platformAdmin bool) (Access, error) {
	var access Access
	err := store.pool.QueryRow(ctx, `
		SELECT owner.email
		FROM rides
		JOIN users owner ON owner.id = rides.owner_id
		WHERE rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1)
	`, requesterID, rideID, platformAdmin).Scan(&access.OwnerEmail)
	if errors.Is(err, pgx.ErrNoRows) {
		return Access{}, ErrForbidden
	}
	if err != nil {
		return Access{}, err
	}

	managerRows, err := store.pool.Query(ctx, `
		SELECT users.id::text, users.email
		FROM ride_managers
		JOIN users ON users.id = ride_managers.user_id
		WHERE ride_managers.ride_id = $1 AND users.deleted_at IS NULL
		ORDER BY lower(users.email)
		LIMIT 200
	`, rideID)
	if err != nil {
		return Access{}, err
	}
	defer managerRows.Close()
	for managerRows.Next() {
		var manager Manager
		if err := managerRows.Scan(&manager.UserID, &manager.Email); err != nil {
			return Access{}, err
		}
		access.Managers = append(access.Managers, manager)
	}
	if err := managerRows.Err(); err != nil {
		return Access{}, err
	}

	inviteRows, err := store.pool.Query(ctx, `
		SELECT id::text, email
		FROM ride_manager_invites
		WHERE ride_id = $1 AND accepted_at IS NULL
		ORDER BY lower(email)
		LIMIT 200
	`, rideID)
	if err != nil {
		return Access{}, err
	}
	defer inviteRows.Close()
	for inviteRows.Next() {
		var invite PendingInvite
		if err := inviteRows.Scan(&invite.ID, &invite.Email); err != nil {
			return Access{}, err
		}
		access.PendingInvites = append(access.PendingInvites, invite)
	}
	return access, inviteRows.Err()
}

func (store *PostgresStore) InviteManager(ctx context.Context, requesterID, rideID, email string, platformAdmin bool) error {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	var ownerID string
	err = tx.QueryRow(ctx, `
		SELECT owner_id::text FROM rides
		WHERE id = $2 AND deleted_at IS NULL AND ($3 OR owner_id = $1)
	`, requesterID, rideID, platformAdmin).Scan(&ownerID)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrForbidden
	}
	if err != nil {
		return err
	}

	var userID string
	err = tx.QueryRow(ctx, `SELECT id::text FROM users WHERE lower(email) = lower($1) AND deleted_at IS NULL`, email).Scan(&userID)
	if err == nil {
		if userID == ownerID {
			return ErrInvalidInput
		}
		_, err = tx.Exec(ctx, `
			INSERT INTO ride_managers (ride_id, user_id) VALUES ($1, $2)
			ON CONFLICT DO NOTHING
		`, rideID, userID)
	} else if errors.Is(err, pgx.ErrNoRows) {
		_, err = tx.Exec(ctx, `
			INSERT INTO ride_manager_invites (ride_id, email, invited_by)
			VALUES ($1, $2, $3)
			ON CONFLICT (ride_id, lower(email)) WHERE accepted_at IS NULL DO NOTHING
		`, rideID, email, requesterID)
	}
	if err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (store *PostgresStore) RemoveManager(ctx context.Context, requesterID, rideID, managerID string, platformAdmin bool) error {
	command, err := store.pool.Exec(ctx, `
		DELETE FROM ride_managers
		USING rides
		WHERE ride_managers.ride_id = rides.id
		  AND rides.id = $2
		  AND ride_managers.user_id = $3
		  AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1)
	`, requesterID, rideID, managerID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}

func (store *PostgresStore) CancelInvite(ctx context.Context, requesterID, rideID, inviteID string, platformAdmin bool) error {
	command, err := store.pool.Exec(ctx, `
		DELETE FROM ride_manager_invites
		USING rides
		WHERE ride_manager_invites.ride_id = rides.id
		  AND rides.id = $2
		  AND ride_manager_invites.id = $3
		  AND ride_manager_invites.accepted_at IS NULL
		  AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1)
	`, requesterID, rideID, inviteID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}

func (store *PostgresStore) AcceptInvites(ctx context.Context, userID, email string) error {
	_, err := store.pool.Exec(ctx, `
		WITH accepted AS (
			UPDATE ride_manager_invites
			SET accepted_at = now()
			WHERE lower(email) = lower($2) AND accepted_at IS NULL
			RETURNING ride_id
		)
		INSERT INTO ride_managers (ride_id, user_id)
		SELECT ride_id, $1 FROM accepted
		ON CONFLICT DO NOTHING
	`, userID, email)
	return err
}

func (store *PostgresStore) ListDates(ctx context.Context, userID, rideID string, platformAdmin bool) ([]RideDate, error) {
	rows, err := store.pool.Query(ctx, `
		SELECT dates.id::text, dates.ride_id::text, COALESCE(dates.route_id::text, ''), dates.ride_date, dates.name,
		       to_char(dates.start_time, 'HH24:MI'), dates.timezone, dates.status,
		       dates.meetup_name, dates.meetup_address, dates.meetup_latitude, dates.meetup_longitude,
		       dates.ride_types, dates.drop_policy, dates.pace_kmh, dates.distance_km, dates.elevation_m, dates.notes
		FROM ride_dates dates
		JOIN rides ON rides.id = dates.ride_id
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND rides.deleted_at IS NULL AND dates.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		ORDER BY dates.ride_date, dates.start_time, dates.id
		LIMIT 500
	`, userID, rideID, platformAdmin)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]RideDate, 0)
	for rows.Next() {
		var date RideDate
		if err := scanRideDate(rows, &date); err != nil {
			return nil, err
		}
		result = append(result, date)
	}
	return result, rows.Err()
}

func (store *PostgresStore) CreateDate(ctx context.Context, userID, rideID string, input DateInput, platformAdmin bool) (RideDate, error) {
	var date RideDate
	row := store.pool.QueryRow(ctx, `
		INSERT INTO ride_dates (
			ride_id, ride_date, name, start_time, timezone, status, meetup_name, meetup_address,
			meetup_latitude, meetup_longitude, ride_types, drop_policy, pace_kmh, distance_km, elevation_m, notes
		)
		SELECT rides.id, $4::date, $5, $6::time, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18
		FROM rides
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		RETURNING id::text, ride_id::text, COALESCE(route_id::text, ''), ride_date, name, to_char(start_time, 'HH24:MI'),
		          timezone, status, meetup_name, meetup_address, meetup_latitude, meetup_longitude,
		          ride_types, drop_policy, pace_kmh, distance_km, elevation_m, notes
	`, userID, rideID, platformAdmin, input.Date, input.Name, input.StartTime, input.Timezone,
		input.Status, input.MeetupName, input.MeetupAddress, input.MeetupLatitude, input.MeetupLongitude,
		input.RideTypes, input.DropPolicy, input.PaceKMH, input.DistanceKM, input.ElevationM, input.Notes)
	err := scanRideDate(row, &date)
	if errors.Is(err, pgx.ErrNoRows) {
		return RideDate{}, ErrForbidden
	}
	return date, err
}

func (store *PostgresStore) GetDate(ctx context.Context, userID, rideID, dateID string, platformAdmin bool) (RideDate, error) {
	var date RideDate
	row := store.pool.QueryRow(ctx, `
		SELECT dates.id::text, dates.ride_id::text, COALESCE(dates.route_id::text, ''), dates.ride_date, dates.name,
		       to_char(dates.start_time, 'HH24:MI'), dates.timezone, dates.status,
		       dates.meetup_name, dates.meetup_address, dates.meetup_latitude, dates.meetup_longitude,
		       dates.ride_types, dates.drop_policy, dates.pace_kmh, dates.distance_km, dates.elevation_m, dates.notes
		FROM ride_dates dates
		JOIN rides ON rides.id = dates.ride_id
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND dates.id = $3 AND rides.deleted_at IS NULL AND dates.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
	`, userID, rideID, dateID, platformAdmin)
	err := scanRideDate(row, &date)
	if errors.Is(err, pgx.ErrNoRows) {
		return RideDate{}, ErrForbidden
	}
	return date, err
}

func (store *PostgresStore) UpdateDate(ctx context.Context, userID, rideID, dateID string, input DateInput, platformAdmin bool) (RideDate, error) {
	var date RideDate
	row := store.pool.QueryRow(ctx, `
		UPDATE ride_dates dates
		SET ride_date = $5::date, name = $6, start_time = $7::time, timezone = $8,
		    status = $9, meetup_name = $10, meetup_address = $11,
		    meetup_latitude = $12, meetup_longitude = $13, ride_types = $14, drop_policy = $15,
		    pace_kmh = $16, distance_km = $17, elevation_m = $18, notes = $19,
		    inherits_schedule = false, updated_at = now()
		FROM rides
		WHERE dates.id = $3 AND dates.ride_id = $2 AND rides.id = $2
		  AND rides.deleted_at IS NULL AND dates.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
		RETURNING dates.id::text, dates.ride_id::text, COALESCE(dates.route_id::text, ''), dates.ride_date, dates.name,
		          to_char(dates.start_time, 'HH24:MI'), dates.timezone, dates.status,
		          dates.meetup_name, dates.meetup_address, dates.meetup_latitude, dates.meetup_longitude,
		          dates.ride_types, dates.drop_policy, dates.pace_kmh, dates.distance_km, dates.elevation_m, dates.notes
	`, userID, rideID, dateID, platformAdmin, input.Date, input.Name, input.StartTime, input.Timezone,
		input.Status, input.MeetupName, input.MeetupAddress, input.MeetupLatitude, input.MeetupLongitude,
		input.RideTypes, input.DropPolicy, input.PaceKMH, input.DistanceKM, input.ElevationM, input.Notes)
	err := scanRideDate(row, &date)
	if errors.Is(err, pgx.ErrNoRows) {
		return RideDate{}, ErrForbidden
	}
	return date, err
}

func (store *PostgresStore) ArchiveDate(ctx context.Context, userID, rideID, dateID string, platformAdmin bool) error {
	command, err := store.pool.Exec(ctx, `
		UPDATE ride_dates dates
		SET status = CASE WHEN schedule_id IS NULL THEN status ELSE 'cancelled' END,
		    deleted_at = CASE WHEN schedule_id IS NULL THEN now() ELSE NULL END,
		    inherits_schedule = false,
		    updated_at = now()
		FROM rides
		WHERE dates.id = $3 AND dates.ride_id = $2 AND rides.id = $2
		  AND dates.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, dateID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	return nil
}
