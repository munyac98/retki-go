package rides

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
)

func (store *PostgresStore) ListSchedules(ctx context.Context, userID, rideID string, platformAdmin bool) ([]Schedule, error) {
	rows, err := store.pool.Query(ctx, `
		SELECT schedules.id::text, schedules.ride_id::text, COALESCE(schedules.route_id::text, ''),
		       schedules.name, schedules.day_of_week, schedules.weeks_of_month,
		       COALESCE(schedules.starts_on::text, ''), COALESCE(schedules.ends_on::text, ''),
		       COALESCE(to_char(schedules.start_time, 'HH24:MI'), ''), schedules.timezone, schedules.active,
		       schedules.meetup_name, schedules.meetup_address, schedules.meetup_latitude, schedules.meetup_longitude,
		       schedules.ride_types, schedules.drop_policy, schedules.pace_kmh, schedules.distance_km,
		       schedules.elevation_m, schedules.notes
		FROM ride_schedules schedules
		JOIN rides ON rides.id = schedules.ride_id
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		WHERE rides.id = $2 AND rides.deleted_at IS NULL AND schedules.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		ORDER BY schedules.day_of_week, schedules.start_time, lower(schedules.name), schedules.id
		LIMIT 200
	`, userID, rideID, platformAdmin)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]Schedule, 0)
	for rows.Next() {
		var schedule Schedule
		if err := scanSchedule(rows, &schedule); err != nil {
			return nil, err
		}
		result = append(result, schedule)
	}
	return result, rows.Err()
}

func (store *PostgresStore) CreateSchedule(ctx context.Context, userID, rideID string, input ScheduleInput, platformAdmin bool) (Schedule, error) {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return Schedule{}, err
	}
	defer tx.Rollback(ctx)

	var schedule Schedule
	err = scanSchedule(tx.QueryRow(ctx, `
		INSERT INTO ride_schedules (
			ride_id, route_id, name, day_of_week, weeks_of_month, starts_on, ends_on, start_time, timezone,
			active, meetup_name, meetup_address, meetup_latitude, meetup_longitude, ride_types, drop_policy,
			pace_kmh, distance_km, elevation_m, notes
		)
		SELECT rides.id, route.id, $5, $6, $7, NULLIF($8, '')::date, NULLIF($9, '')::date,
		       $10::time, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22
		FROM rides
		LEFT JOIN ride_managers ON ride_managers.ride_id = rides.id AND ride_managers.user_id = $1
		LEFT JOIN saved_routes route
		  ON route.id = NULLIF($4, '')::uuid AND route.ride_id = rides.id AND route.deleted_at IS NULL
		WHERE rides.id = $2 AND rides.deleted_at IS NULL
		  AND ($3 OR rides.owner_id = $1 OR ride_managers.user_id IS NOT NULL)
		  AND ($4 = '' OR route.id IS NOT NULL)
		RETURNING id::text, ride_id::text, COALESCE(route_id::text, ''), name, day_of_week, weeks_of_month,
		          COALESCE(starts_on::text, ''), COALESCE(ends_on::text, ''), COALESCE(to_char(start_time, 'HH24:MI'), ''),
		          timezone, active, meetup_name, meetup_address, meetup_latitude, meetup_longitude,
		          ride_types, drop_policy, pace_kmh, distance_km, elevation_m, notes
	`, scheduleArgs(userID, rideID, platformAdmin, input)...), &schedule)
	if errors.Is(err, pgx.ErrNoRows) {
		return Schedule{}, ErrForbidden
	}
	if err != nil {
		return Schedule{}, err
	}
	if err := materializeSchedule(ctx, tx, schedule.ID); err != nil {
		return Schedule{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Schedule{}, err
	}
	return schedule, nil
}

func (store *PostgresStore) UpdateSchedule(ctx context.Context, userID, rideID, scheduleID string, input ScheduleInput, platformAdmin bool) (Schedule, error) {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return Schedule{}, err
	}
	defer tx.Rollback(ctx)

	args := append([]any{userID, rideID, scheduleID, platformAdmin}, scheduleInputArgs(input)...)
	var schedule Schedule
	err = scanSchedule(tx.QueryRow(ctx, `
		UPDATE ride_schedules schedules
		SET route_id = route.id, name = $6, day_of_week = $7, weeks_of_month = $8,
		    starts_on = NULLIF($9, '')::date, ends_on = NULLIF($10, '')::date,
		    start_time = $11::time, timezone = $12, active = $13, meetup_name = $14,
		    meetup_address = $15, meetup_latitude = $16, meetup_longitude = $17,
		    ride_types = $18, drop_policy = $19, pace_kmh = $20, distance_km = $21,
		    elevation_m = $22, notes = $23, updated_at = now()
		FROM rides
		LEFT JOIN saved_routes route
		  ON route.id = NULLIF($5, '')::uuid AND route.ride_id = rides.id AND route.deleted_at IS NULL
		WHERE schedules.id = $3 AND schedules.ride_id = $2 AND rides.id = $2
		  AND schedules.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
		  AND ($5 = '' OR route.id IS NOT NULL)
		RETURNING schedules.id::text, schedules.ride_id::text, COALESCE(schedules.route_id::text, ''),
		          schedules.name, schedules.day_of_week, schedules.weeks_of_month,
		          COALESCE(schedules.starts_on::text, ''), COALESCE(schedules.ends_on::text, ''),
		          COALESCE(to_char(schedules.start_time, 'HH24:MI'), ''), schedules.timezone, schedules.active,
		          schedules.meetup_name, schedules.meetup_address, schedules.meetup_latitude,
		          schedules.meetup_longitude, schedules.ride_types, schedules.drop_policy,
		          schedules.pace_kmh, schedules.distance_km, schedules.elevation_m, schedules.notes
	`, args...), &schedule)
	if errors.Is(err, pgx.ErrNoRows) {
		return Schedule{}, ErrForbidden
	}
	if err != nil {
		return Schedule{}, err
	}
	// Remove only inherited dates that no longer match the recurrence. Retain IDs
	// for surviving departures so date_id links and per-date references stay valid.
	if _, err := tx.Exec(ctx, `
        UPDATE ride_dates dates SET deleted_at=now(),updated_at=now()
        FROM ride_schedules schedules
        WHERE schedules.id=$1 AND dates.schedule_id=schedules.id
          AND dates.inherits_schedule AND dates.ride_date>=CURRENT_DATE AND dates.deleted_at IS NULL
          AND (NOT schedules.active
            OR dates.ride_date<GREATEST(CURRENT_DATE,COALESCE(schedules.starts_on,CURRENT_DATE))
            OR dates.ride_date>LEAST((CURRENT_DATE+INTERVAL '18 months')::date,COALESCE(schedules.ends_on,(CURRENT_DATE+INTERVAL '18 months')::date))
            OR EXTRACT(DOW FROM dates.ride_date)::int<>schedules.day_of_week
            OR (cardinality(schedules.weeks_of_month)>0 AND NOT ((((EXTRACT(DAY FROM dates.ride_date)::int-1)/7)+1)=ANY(schedules.weeks_of_month))))
    `, schedule.ID); err != nil {
		return Schedule{}, err
	}
	if _, err := tx.Exec(ctx, `
        UPDATE ride_dates dates
        SET route_id=schedules.route_id,name=schedules.name,start_time=schedules.start_time,timezone=schedules.timezone,
            meetup_name=schedules.meetup_name,meetup_address=schedules.meetup_address,
            meetup_latitude=schedules.meetup_latitude,meetup_longitude=schedules.meetup_longitude,
            ride_types=schedules.ride_types,drop_policy=schedules.drop_policy,pace_kmh=schedules.pace_kmh,
            distance_km=schedules.distance_km,elevation_m=schedules.elevation_m,notes=schedules.notes,updated_at=now()
        FROM ride_schedules schedules
        WHERE schedules.id=$1 AND dates.schedule_id=schedules.id
          AND dates.inherits_schedule AND dates.ride_date>=CURRENT_DATE AND dates.deleted_at IS NULL
    `, schedule.ID); err != nil {
		return Schedule{}, err
	}

	if err := materializeSchedule(ctx, tx, schedule.ID); err != nil {
		return Schedule{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Schedule{}, err
	}
	return schedule, nil
}

func (store *PostgresStore) ArchiveSchedule(ctx context.Context, userID, rideID, scheduleID string, platformAdmin bool) error {
	tx, err := store.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	command, err := tx.Exec(ctx, `
		UPDATE ride_schedules schedules
		SET deleted_at = now(), active = false, updated_at = now()
		FROM rides
		WHERE schedules.id = $3 AND schedules.ride_id = $2 AND rides.id = $2
		  AND schedules.deleted_at IS NULL AND rides.deleted_at IS NULL
		  AND ($4 OR rides.owner_id = $1 OR EXISTS (
		      SELECT 1 FROM ride_managers WHERE ride_id = rides.id AND user_id = $1
		  ))
	`, userID, rideID, scheduleID, platformAdmin)
	if err != nil {
		return err
	}
	if command.RowsAffected() == 0 {
		return ErrForbidden
	}
	if _, err := tx.Exec(ctx, `
		UPDATE ride_dates
		SET deleted_at = now(), updated_at = now()
		WHERE schedule_id = $1 AND inherits_schedule AND ride_date >= CURRENT_DATE AND deleted_at IS NULL
	`, scheduleID); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

type scheduleScanner interface {
	Scan(...any) error
}

func scanSchedule(row scheduleScanner, schedule *Schedule) error {
	return row.Scan(&schedule.ID, &schedule.RideID, &schedule.RouteID, &schedule.Name, &schedule.DayOfWeek,
		&schedule.WeeksOfMonth, &schedule.StartsOn, &schedule.EndsOn, &schedule.StartTime, &schedule.Timezone,
		&schedule.Active, &schedule.MeetupName, &schedule.MeetupAddress, &schedule.MeetupLatitude,
		&schedule.MeetupLongitude, &schedule.RideTypes, &schedule.DropPolicy, &schedule.PaceKMH,
		&schedule.DistanceKM, &schedule.ElevationM, &schedule.Notes)
}

func scheduleArgs(userID, rideID string, platformAdmin bool, input ScheduleInput) []any {
	return append([]any{userID, rideID, platformAdmin}, scheduleInputArgs(input)...)
}

func scheduleInputArgs(input ScheduleInput) []any {
	return []any{input.RouteID, input.Name, input.DayOfWeek, input.WeeksOfMonth, input.StartsOn, input.EndsOn,
		input.StartTime, input.Timezone, input.Active, input.MeetupName, input.MeetupAddress,
		input.MeetupLatitude, input.MeetupLongitude, input.RideTypes, input.DropPolicy, input.PaceKMH,
		input.DistanceKM, input.ElevationM, input.Notes}
}

func materializeSchedule(ctx context.Context, tx pgx.Tx, scheduleID string) error {
	_, err := tx.Exec(ctx, `
		WITH schedule AS (
			SELECT * FROM ride_schedules WHERE id = $1 AND active AND start_time IS NOT NULL AND deleted_at IS NULL
		), candidates AS (
			SELECT schedule.*, day::date AS occurrence_date
			FROM schedule
			CROSS JOIN LATERAL generate_series(
				GREATEST(CURRENT_DATE, COALESCE(schedule.starts_on, CURRENT_DATE)),
				LEAST((CURRENT_DATE + INTERVAL '18 months')::date,
				      COALESCE(schedule.ends_on, (CURRENT_DATE + INTERVAL '18 months')::date)),
				INTERVAL '1 day'
			) day
			WHERE EXTRACT(DOW FROM day)::int = schedule.day_of_week
			  AND (
				cardinality(schedule.weeks_of_month) = 0
				OR (((EXTRACT(DAY FROM day)::int - 1) / 7) + 1) = ANY(schedule.weeks_of_month)
			  )
		)
		INSERT INTO ride_dates (
			ride_id, route_id, schedule_id, inherits_schedule, ride_date, name, start_time, timezone,
			status, meetup_name, meetup_address, meetup_latitude, meetup_longitude, ride_types,
			drop_policy, pace_kmh, distance_km, elevation_m, notes
		)
		SELECT ride_id, route_id, id, true, occurrence_date, name, start_time, timezone,
		       'scheduled', meetup_name, meetup_address, meetup_latitude, meetup_longitude, ride_types,
		       drop_policy, pace_kmh, distance_km, elevation_m, notes
		FROM candidates
		ON CONFLICT (schedule_id, ride_date)
		WHERE schedule_id IS NOT NULL AND deleted_at IS NULL
		DO NOTHING
	`, scheduleID)
	return err
}

func (store *PostgresStore) refreshScheduleHorizon(ctx context.Context) error {
	_, err := store.pool.Exec(ctx, `
		WITH eligible AS (
			SELECT schedules.*,
			       LEAST((CURRENT_DATE + INTERVAL '18 months')::date,
			             COALESCE(schedules.ends_on, (CURRENT_DATE + INTERVAL '18 months')::date)) AS horizon_end
			FROM ride_schedules schedules
			WHERE schedules.active AND schedules.start_time IS NOT NULL AND schedules.deleted_at IS NULL
			  AND COALESCE(schedules.ends_on, CURRENT_DATE) >= CURRENT_DATE
		), stale AS (
			SELECT eligible.*
			FROM eligible
			WHERE NOT EXISTS (
				SELECT 1 FROM ride_dates dates
				WHERE dates.schedule_id = eligible.id AND dates.deleted_at IS NULL
				  AND dates.ride_date BETWEEN eligible.horizon_end - 45 AND eligible.horizon_end
			)
		), candidates AS (
			SELECT stale.*, day::date AS occurrence_date
			FROM stale
			CROSS JOIN LATERAL generate_series(
				GREATEST(CURRENT_DATE, COALESCE(stale.starts_on, CURRENT_DATE)),
				stale.horizon_end,
				INTERVAL '1 day'
			) day
			WHERE EXTRACT(DOW FROM day)::int = stale.day_of_week
			  AND (cardinality(stale.weeks_of_month) = 0
			       OR (((EXTRACT(DAY FROM day)::int - 1) / 7) + 1) = ANY(stale.weeks_of_month))
		)
		INSERT INTO ride_dates (
			ride_id, route_id, schedule_id, inherits_schedule, ride_date, name, start_time,
			timezone, status, meetup_name, meetup_address, meetup_latitude, meetup_longitude,
			ride_types, drop_policy, pace_kmh, distance_km, elevation_m, notes
		)
		SELECT ride_id, route_id, id, true, occurrence_date, name, start_time, timezone,
		       'scheduled', meetup_name, meetup_address, meetup_latitude, meetup_longitude,
		       ride_types, drop_policy, pace_kmh, distance_km, elevation_m, notes
		FROM candidates
		ON CONFLICT (schedule_id, ride_date)
		WHERE schedule_id IS NOT NULL AND deleted_at IS NULL
		DO NOTHING
	`)
	return err
}
