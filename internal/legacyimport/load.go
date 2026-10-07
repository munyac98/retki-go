package legacyimport

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

func loadSource(ctx context.Context, pool *pgxpool.Pool) (sourceData, error) {
	tx, err := pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly})
	if err != nil {
		return sourceData{}, fmt.Errorf("begin legacy snapshot: %w", err)
	}
	defer tx.Rollback(ctx)

	var data sourceData
	if data.Users, err = loadUsers(ctx, tx); err != nil {
		return sourceData{}, err
	}
	if data.Rides, err = loadRides(ctx, tx); err != nil {
		return sourceData{}, err
	}
	if data.Managers, err = loadManagers(ctx, tx); err != nil {
		return sourceData{}, err
	}
	if data.Routes, err = loadRoutes(ctx, tx); err != nil {
		return sourceData{}, err
	}
	if data.Schedules, err = loadSchedules(ctx, tx); err != nil {
		return sourceData{}, err
	}
	if data.Occurrences, err = loadOccurrences(ctx, tx); err != nil {
		return sourceData{}, err
	}
	if data.Links, err = loadLinks(ctx, tx); err != nil {
		return sourceData{}, err
	}
	if data.Places, err = loadPlaces(ctx, tx); err != nil {
		return sourceData{}, err
	}
	if data.MapDefaults, err = loadMapDefaults(ctx, tx); err != nil {
		return sourceData{}, err
	}
	return data, nil
}

func loadUsers(ctx context.Context, tx pgx.Tx) ([]legacyUser, error) {
	rows, err := tx.Query(ctx, `SELECT id, email, role::text, "createdAt", "updatedAt" FROM "User" ORDER BY id`)
	if err != nil {
		return nil, fmt.Errorf("read legacy users: %w", err)
	}
	defer rows.Close()
	result := make([]legacyUser, 0)
	for rows.Next() {
		var item legacyUser
		if err := rows.Scan(&item.ID, &item.Email, &item.Role, &item.CreatedAt, &item.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scan legacy user: %w", err)
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func loadRides(ctx context.Context, tx pgx.Tx) ([]legacyRide, error) {
	rows, err := tx.Query(ctx, `
		SELECT id, "ownerId", name, slug, city, description, tags, "imageUrl", units::text,
		       active, visibility::text,
		       "verifiedAt", "createdAt", "updatedAt", "deletedAt"
		FROM "GroupRide" ORDER BY id
	`)
	if err != nil {
		return nil, fmt.Errorf("read legacy rides: %w", err)
	}
	defer rows.Close()
	result := make([]legacyRide, 0)
	for rows.Next() {
		var item legacyRide
		if err := rows.Scan(&item.ID, &item.OwnerID, &item.Name, &item.Slug, &item.City, &item.Description,
			&item.Tags, &item.ImageURL, &item.Units,
			&item.Active, &item.Visibility, &item.VerifiedAt, &item.CreatedAt, &item.UpdatedAt, &item.DeletedAt); err != nil {
			return nil, fmt.Errorf("scan legacy ride: %w", err)
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func loadManagers(ctx context.Context, tx pgx.Tx) ([]legacyManager, error) {
	rows, err := tx.Query(ctx, `SELECT "groupRideId", "userId", "createdAt" FROM "RideManager" ORDER BY "groupRideId", "userId"`)
	if err != nil {
		return nil, fmt.Errorf("read legacy ride managers: %w", err)
	}
	defer rows.Close()
	result := make([]legacyManager, 0)
	for rows.Next() {
		var item legacyManager
		if err := rows.Scan(&item.RideID, &item.UserID, &item.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan legacy ride manager: %w", err)
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func loadRoutes(ctx context.Context, tx pgx.Tx) ([]legacyRoute, error) {
	rows, err := tx.Query(ctx, `
		SELECT id, "groupRideId", name, "rideTypes"::text[], "routeSourceType"::text,
		       "routePolyline", "routeWaypoints", "routeElevationProfile", "routeAnnotations",
		       "distanceKm", "routeElevationGainM", "routeElevationLossM", "elevationM", "externalRouteUrl",
		       "createdAt", "updatedAt", "deletedAt"
		FROM "SavedRoute" ORDER BY id
	`)
	if err != nil {
		return nil, fmt.Errorf("read legacy saved routes: %w", err)
	}
	defer rows.Close()
	result := make([]legacyRoute, 0)
	for rows.Next() {
		var item legacyRoute
		if err := rows.Scan(&item.ID, &item.RideID, &item.Name, &item.RideTypes, &item.SourceType,
			&item.Polyline, &item.Waypoints, &item.ElevationProfile, &item.Annotations,
			&item.DistanceKM, &item.ElevationGainM, &item.ElevationLossM, &item.ElevationM, &item.ExternalURL,
			&item.CreatedAt, &item.UpdatedAt, &item.DeletedAt); err != nil {
			return nil, fmt.Errorf("scan legacy saved route: %w", err)
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func loadSchedules(ctx context.Context, tx pgx.Tx) ([]legacySchedule, error) {
	rows, err := tx.Query(ctx, `
		SELECT id, "groupRideId", name, "rideTypes"::text[], "dropPolicy"::text,
		       "paceKmh", "distanceKm", "elevationM", "startTime", "meetupSpotName",
		       "meetupSpotLat", "meetupSpotLng", "dayOfWeek", "weeksOfMonth",
		       "startsOn", "endsOn", "routeSourceType"::text, "routePolyline", "routeWaypoints",
		       "routeElevationProfile", "routeAnnotations", "routeAlternatives",
		       "routeElevationGainM", "routeElevationLossM", "externalRouteUrl",
		       active, "createdAt", "updatedAt", "deletedAt"
		FROM "Ride" ORDER BY id
	`)
	if err != nil {
		return nil, fmt.Errorf("read legacy schedules: %w", err)
	}
	defer rows.Close()
	result := make([]legacySchedule, 0)
	for rows.Next() {
		var item legacySchedule
		if err := rows.Scan(&item.ID, &item.RideID, &item.Name, &item.RideTypes, &item.DropPolicy,
			&item.PaceKMH, &item.DistanceKM, &item.ElevationM, &item.StartTime, &item.MeetupName,
			&item.MeetupLatitude, &item.MeetupLongitude, &item.DayOfWeek, &item.WeeksOfMonth,
			&item.StartsOn, &item.EndsOn, &item.SourceType, &item.Polyline, &item.Waypoints,
			&item.ElevationProfile, &item.Annotations, &item.Alternatives,
			&item.ElevationGainM, &item.ElevationLossM, &item.ExternalURL,
			&item.Active, &item.CreatedAt, &item.UpdatedAt, &item.DeletedAt); err != nil {
			return nil, fmt.Errorf("scan legacy schedule: %w", err)
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func loadOccurrences(ctx context.Context, tx pgx.Tx) ([]legacyOccurrence, error) {
	rows, err := tx.Query(ctx, `
		SELECT id, "rideId", date, status::text, "inheritsDefaults", name, "startTime",
		       "meetupSpotName", "meetupSpotLat", "meetupSpotLng", "paceKmh", "distanceKm",
		       "elevationM", "routeSourceType"::text, "routePolyline", "routeWaypoints",
		       "routeElevationProfile", "routeAnnotations", "routeAlternatives",
		       "routeElevationGainM", "routeElevationLossM", "externalRouteUrl",
		       notes, "createdAt", "updatedAt"
		FROM "RideOccurrence" ORDER BY id
	`)
	if err != nil {
		return nil, fmt.Errorf("read legacy ride occurrences: %w", err)
	}
	defer rows.Close()
	result := make([]legacyOccurrence, 0)
	for rows.Next() {
		var item legacyOccurrence
		if err := rows.Scan(&item.ID, &item.ScheduleID, &item.Date, &item.Status, &item.Inherits,
			&item.Name, &item.StartTime, &item.MeetupName, &item.MeetupLatitude, &item.MeetupLongitude,
			&item.PaceKMH, &item.DistanceKM, &item.ElevationM, &item.SourceType, &item.Polyline,
			&item.Waypoints, &item.ElevationProfile, &item.Annotations, &item.Alternatives,
			&item.ElevationGainM, &item.ElevationLossM, &item.ExternalURL,
			&item.Notes, &item.CreatedAt, &item.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scan legacy ride occurrence: %w", err)
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func loadLinks(ctx context.Context, tx pgx.Tx) ([]legacyLink, error) {
	rows, err := tx.Query(ctx, `
		SELECT id, "groupRideId", label, url, type::text, required, "sortOrder"
		FROM "GroupRideUpdateLink" ORDER BY "groupRideId", "sortOrder", id
	`)
	if err != nil {
		return nil, fmt.Errorf("read legacy ride links: %w", err)
	}
	defer rows.Close()
	result := make([]legacyLink, 0)
	for rows.Next() {
		var item legacyLink
		if err := rows.Scan(&item.ID, &item.RideID, &item.Label, &item.URL, &item.Type, &item.Required, &item.SortOrder); err != nil {
			return nil, fmt.Errorf("scan legacy ride link: %w", err)
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func loadPlaces(ctx context.Context, tx pgx.Tx) ([]legacyPlace, error) {
	rows, err := tx.Query(ctx, `
		SELECT id, slug, name, type::text, address, city, latitude, longitude, "websiteUrl",
		       active, "createdAt", "updatedAt", "deletedAt"
		FROM "CyclingPlace" ORDER BY id
	`)
	if err != nil {
		return nil, fmt.Errorf("read legacy cycling places: %w", err)
	}
	defer rows.Close()
	result := make([]legacyPlace, 0)
	for rows.Next() {
		var item legacyPlace
		if err := rows.Scan(&item.ID, &item.Slug, &item.Name, &item.Type, &item.Address, &item.City,
			&item.Latitude, &item.Longitude, &item.Website, &item.Active, &item.CreatedAt, &item.UpdatedAt, &item.DeletedAt); err != nil {
			return nil, fmt.Errorf("scan legacy cycling place: %w", err)
		}
		result = append(result, item)
	}
	return result, rows.Err()
}

func loadMapDefaults(ctx context.Context, tx pgx.Tx) (*legacyMapDefaults, error) {
	var item legacyMapDefaults
	err := tx.QueryRow(ctx, `
		SELECT "mapTheme", "mapDimension", "mapLightPreset", "updatedAt"
		FROM "SiteSettings" ORDER BY id LIMIT 1
	`).Scan(&item.Style, &item.Dimension, &item.LightPreset, &item.UpdatedAt)
	if err == pgx.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("read legacy map defaults: %w", err)
	}
	return &item, nil
}
