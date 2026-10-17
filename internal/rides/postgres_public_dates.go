package rides

import (
	"context"
	"errors"
	"github.com/jackc/pgx/v5"
)

const publicDateColumns = `SELECT dates.id::text, dates.ride_id::text, COALESCE(dates.route_id::text, ''), dates.ride_date, dates.name,
 to_char(dates.start_time, 'HH24:MI:SS.US'), dates.timezone, dates.status,
 dates.meetup_name, dates.meetup_address, dates.meetup_latitude, dates.meetup_longitude,
 dates.ride_types, dates.drop_policy, dates.pace_kmh, dates.distance_km, dates.elevation_m, dates.notes
 FROM ride_dates dates WHERE dates.ride_id = $1 AND dates.deleted_at IS NULL`

// Called only after GetPublicBySlug authorizes the parent ride. Tuple cursors keep
// equal-day/equal-time dates stable without OFFSET or loading the full horizon.
func (store *PostgresStore) loadPublicDatePage(ctx context.Context, ride *PublicRide, query PublicDateQuery) error {
	if err := validatePublicDateQuery(query); err != nil {
		return err
	}
	sql := publicDateColumns + ` AND dates.ride_date >= CURRENT_DATE`
	args := []any{ride.ID}
	reverse := query.Before != ""
	cursor := query.After
	if reverse {
		cursor = query.Before
	}
	if cursor != "" {
		key, err := decodePublicDateCursor(cursor)
		if err != nil {
			return err
		}
		operator := ">"
		if reverse {
			operator = "<"
		}
		sql += ` AND (dates.ride_date,dates.start_time,dates.id) ` + operator + ` ($2::date,$3::time,$4::uuid)`
		args = append(args, key.Day, key.Clock, key.ID)
	}
	if reverse {
		sql += ` ORDER BY dates.ride_date DESC,dates.start_time DESC,dates.id DESC LIMIT 7`
	} else {
		sql += ` ORDER BY dates.ride_date,dates.start_time,dates.id LIMIT 7`
	}
	rows, err := store.pool.Query(ctx, sql, args...)
	if err != nil {
		return err
	}
	for rows.Next() {
		var date RideDate
		if err := scanPublicRideDate(rows, &date); err != nil {
			rows.Close()
			return err
		}
		ride.Dates = append(ride.Dates, date)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return err
	}
	extra := len(ride.Dates) > PublicDatePageSize
	if extra {
		ride.Dates = ride.Dates[:PublicDatePageSize]
	}
	if reverse {
		for i, j := 0, len(ride.Dates)-1; i < j; i, j = i+1, j-1 {
			ride.Dates[i], ride.Dates[j] = ride.Dates[j], ride.Dates[i]
		}
	}
	if len(ride.Dates) > 0 {
		first, last := ride.Dates[0], ride.Dates[len(ride.Dates)-1]
		// One indexed existence probe establishes the opposite navigation direction;
		// the requested direction uses the seventh-row lookahead.
		edge, operator := first, "<"
		if reverse {
			edge, operator = last, ">"
		}
		var opposite bool
		err = store.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM ride_dates WHERE ride_id=$1 AND deleted_at IS NULL AND ride_date>=CURRENT_DATE AND (ride_date,start_time,id) `+operator+` ($2::date,$3::time,$4::uuid))`, ride.ID, edge.Date, edge.publicStartTime, edge.ID).Scan(&opposite)
		if err != nil {
			return err
		}
		if (!reverse && opposite) || (reverse && extra) {
			ride.PreviousDates = encodePublicDateCursor(first)
		}
		if (!reverse && extra) || (reverse && opposite) {
			ride.NextDates = encodePublicDateCursor(last)
		}
	}
	if query.Date == "" && query.DateID == "" {
		if len(ride.Dates) > 0 {
			selected := ride.Dates[0]
			ride.SelectedDate = &selected
		}
		return nil
	}
	// The chosen date is independent of the page. Date-based share URLs keep working
	// beyond the old 100-row cutoff, and browsing never swaps the displayed route.
	for _, date := range ride.Dates {
		if (query.DateID != "" && date.ID == query.DateID) || (query.DateID == "" && date.Date.Format("2006-01-02") == query.Date) {
			selected := date
			ride.SelectedDate = &selected
			return nil
		}
	}
	var selected RideDate
	selectedSQL := publicDateColumns + ` AND dates.ride_date>=CURRENT_DATE-30`
	var key any = query.Date
	if query.DateID != "" {
		selectedSQL += ` AND dates.id=$2::uuid`
		key = query.DateID
	} else {
		selectedSQL += ` AND dates.ride_date=$2::date`
	}
	err = scanPublicRideDate(store.pool.QueryRow(ctx, selectedSQL+` ORDER BY dates.start_time,dates.id LIMIT 1`, ride.ID, key), &selected)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil
	}
	if err == nil {
		ride.SelectedDate = &selected
	}
	return err
}

func scanPublicRideDate(row rideDateScanner, date *RideDate) error {
	if err := scanRideDate(row, date); err != nil {
		return err
	}
	date.publicStartTime = date.StartTime
	date.StartTime = date.StartTime[:5]
	return nil
}
