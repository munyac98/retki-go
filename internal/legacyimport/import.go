package legacyimport

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrTargetNotEmpty  = errors.New("target database already contains application data")
	ErrAlreadyImported = errors.New("this legacy database was already imported")
	ErrLossyImport     = errors.New("legacy data would be skipped; review the dry-run summary and explicitly allow lossy import")
)

type Options struct {
	Apply             bool
	AllowLossy        bool
	SourceFingerprint string
}

func Fingerprint(databaseURL string) string {
	digest := sha256.Sum256([]byte(strings.TrimSpace(databaseURL)))
	return hex.EncodeToString(digest[:])
}

func Run(ctx context.Context, source, target *pgxpool.Pool, options Options) (Summary, error) {
	if len(options.SourceFingerprint) != 64 {
		return Summary{}, fmt.Errorf("source fingerprint is invalid")
	}
	data, err := loadSource(ctx, source)
	if err != nil {
		return Summary{}, err
	}
	if err := validateSource(data); err != nil {
		return Summary{}, fmt.Errorf("validate legacy data: %w", err)
	}
	tx, err := target.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.Serializable})
	if err != nil {
		return Summary{}, fmt.Errorf("begin target import: %w", err)
	}
	defer tx.Rollback(ctx)
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtext('retki-legacy-import'))`); err != nil {
		return Summary{}, fmt.Errorf("lock target import: %w", err)
	}
	if err := ensureTargetReady(ctx, tx, options.SourceFingerprint); err != nil {
		return Summary{}, err
	}
	worker := importer{tx: tx, data: data, scheduleByID: make(map[int]legacySchedule), scheduleRouteIDs: make(map[int]string)}
	for _, schedule := range data.Schedules {
		worker.scheduleByID[schedule.ID] = schedule
	}
	if err := worker.apply(ctx); err != nil {
		return Summary{}, err
	}
	if options.Apply && !options.AllowLossy && (worker.summary.SkippedUnattachedRoutes > 0 || worker.summary.SkippedUnsupportedRoutes > 0) {
		return Summary{}, ErrLossyImport
	}
	encodedSummary, err := json.Marshal(worker.summary)
	if err != nil {
		return Summary{}, fmt.Errorf("encode import summary: %w", err)
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO legacy_import_runs (source_fingerprint, summary)
		VALUES ($1, $2::jsonb)
	`, options.SourceFingerprint, encodedSummary); err != nil {
		return Summary{}, fmt.Errorf("record legacy import: %w", err)
	}
	if !options.Apply {
		return worker.summary, nil
	}
	if err := tx.Commit(ctx); err != nil {
		return Summary{}, fmt.Errorf("commit legacy import: %w", err)
	}
	return worker.summary, nil
}

func ensureTargetReady(ctx context.Context, tx pgx.Tx, fingerprint string) error {
	var imported bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM legacy_import_runs WHERE source_fingerprint = $1)`, fingerprint).Scan(&imported); err != nil {
		return fmt.Errorf("check prior legacy import (are all migrations applied?): %w", err)
	}
	if imported {
		return ErrAlreadyImported
	}
	var rows int64
	if err := tx.QueryRow(ctx, `
		SELECT
		  (SELECT count(*) FROM users) +
		  (SELECT count(*) FROM rides) +
		  (SELECT count(*) FROM cycling_places) +
		  (SELECT count(*) FROM saved_routes) +
		  (SELECT count(*) FROM ride_schedules) +
		  (SELECT count(*) FROM ride_dates) +
		  (SELECT count(*) FROM ride_links)
	`).Scan(&rows); err != nil {
		return fmt.Errorf("check target database: %w", err)
	}
	if rows != 0 {
		return ErrTargetNotEmpty
	}
	return nil
}

type importer struct {
	tx               pgx.Tx
	data             sourceData
	summary          Summary
	scheduleByID     map[int]legacySchedule
	scheduleRouteIDs map[int]string
}

func (worker *importer) apply(ctx context.Context) error {
	needsSystemOwner := false
	for _, ride := range worker.data.Rides {
		needsSystemOwner = needsSystemOwner || ride.OwnerID == nil
	}
	for _, route := range worker.data.Routes {
		needsSystemOwner = needsSystemOwner || route.RideID == nil
	}
	if needsSystemOwner {
		if _, err := worker.tx.Exec(ctx, `
			INSERT INTO users (id, email, platform_role, created_at, updated_at)
			VALUES ($1, 'imported-rides@retki.invalid', 'user', now(), now())
		`, systemOwnerID()); err != nil {
			return fmt.Errorf("create imported-rides owner: %w", err)
		}
	}
	if err := worker.importUsers(ctx); err != nil {
		return err
	}
	if err := worker.importRides(ctx); err != nil {
		return err
	}
	if err := worker.importManagers(ctx); err != nil {
		return err
	}
	if err := worker.importSavedRoutes(ctx); err != nil {
		return err
	}
	if err := worker.importSchedules(ctx); err != nil {
		return err
	}
	if err := worker.materializeSchedules(ctx); err != nil {
		return err
	}
	if err := worker.importOccurrences(ctx); err != nil {
		return err
	}
	if err := worker.importLinks(ctx); err != nil {
		return err
	}
	if err := worker.importPlaces(ctx); err != nil {
		return err
	}
	return worker.importMapDefaults(ctx)
}

func (worker *importer) importUsers(ctx context.Context) error {
	for _, item := range worker.data.Users {
		if _, err := worker.tx.Exec(ctx, `
			INSERT INTO users (id, email, platform_role, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5)
		`, stableID("user", item.ID), strings.ToLower(strings.TrimSpace(item.Email)), mappedRole(item.Role), item.CreatedAt, item.UpdatedAt); err != nil {
			return fmt.Errorf("import legacy user %d: %w", item.ID, err)
		}
		worker.summary.Users++
	}
	return nil
}

func (worker *importer) importRides(ctx context.Context) error {
	for _, item := range worker.data.Rides {
		ownerID := systemOwnerID()
		if item.OwnerID != nil {
			ownerID = stableID("user", *item.OwnerID)
		}
		visibility := mappedVisibility(item.Visibility)
		var publishedAt *time.Time
		if visibility != "private" && item.Active && item.DeletedAt == nil {
			published := item.CreatedAt
			if item.VerifiedAt != nil {
				published = *item.VerifiedAt
			}
			publishedAt = &published
		}
		if _, err := worker.tx.Exec(ctx, `
			INSERT INTO rides (
			  id, owner_id, name, slug, city, description, tags, image_url, units,
			  visibility, published_at, created_at, updated_at, deleted_at
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
		`, stableID("ride", item.ID), ownerID, strings.TrimSpace(item.Name), strings.TrimSpace(item.Slug),
			value(item.City), value(item.Description), item.Tags, item.ImageURL, mappedUnits(item.Units),
			visibility, publishedAt, item.CreatedAt, item.UpdatedAt, item.DeletedAt); err != nil {
			return fmt.Errorf("import legacy group ride %d: %w", item.ID, err)
		}
		worker.summary.Rides++
	}
	return nil
}

func (worker *importer) importManagers(ctx context.Context) error {
	for _, item := range worker.data.Managers {
		if _, err := worker.tx.Exec(ctx, `
			INSERT INTO ride_managers (ride_id, user_id, created_at) VALUES ($1, $2, $3)
		`, stableID("ride", item.RideID), stableID("user", item.UserID), item.CreatedAt); err != nil {
			return fmt.Errorf("import legacy ride manager %d/%d: %w", item.RideID, item.UserID, err)
		}
		worker.summary.Managers++
	}
	return nil
}

func (worker *importer) importSavedRoutes(ctx context.Context) error {
	for _, item := range worker.data.Routes {
		geometry, measuredDistance, geometryErr := routeGeometry(item.Polyline, item.ElevationProfile)
		if geometryErr != nil {
			geometry = nil
			measuredDistance = 0
		}
		distance := measuredDistance
		if item.DistanceKM != nil && *item.DistanceKM > 0 {
			distance = *item.DistanceKM * 1000
		}
		elevation := valueOr(item.ElevationGainM, valueOr(item.ElevationM, 0))
		ownerID := systemOwnerID()
		var rideID *string
		if item.RideID != nil {
			resolvedRideID := stableID("ride", *item.RideID)
			rideID = &resolvedRideID
			var err error
			ownerID, err = worker.ownerID(ctx, *item.RideID)
			if err != nil {
				return err
			}
		}
		if _, err := worker.tx.Exec(ctx, `
			INSERT INTO saved_routes (
			  id, ride_id, created_by, name, ride_type, source_type, geometry,
			  distance_m, elevation_gain_m, encoded_polyline, encoded_waypoints,
			  encoded_elevation_profile, annotations, elevation_loss_m, external_url,
			  created_at, updated_at, deleted_at
			) VALUES (
			  $1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12,
			  $13::jsonb, $14, $15, $16, $17, $18
			)
		`, stableID("saved-route", item.ID), rideID, ownerID,
			strings.TrimSpace(item.Name), primaryRideType(item.RideTypes), mappedRouteSource(item.SourceType),
			geometry, distance, max(item.ElevationGainM, elevation), item.Polyline, item.Waypoints,
			item.ElevationProfile, nullableJSON(item.Annotations), item.ElevationLossM, item.ExternalURL,
			item.CreatedAt, item.UpdatedAt, item.DeletedAt); err != nil {
			return fmt.Errorf("import legacy saved route %d: %w", item.ID, err)
		}
		worker.summary.SavedRoutes++
	}
	return nil
}

func (worker *importer) ownerID(ctx context.Context, legacyRideID int) (string, error) {
	var ownerID string
	if err := worker.tx.QueryRow(ctx, `SELECT owner_id::text FROM rides WHERE id = $1`, stableID("ride", legacyRideID)).Scan(&ownerID); err != nil {
		return "", fmt.Errorf("find owner for legacy ride %d: %w", legacyRideID, err)
	}
	return ownerID, nil
}

func routeGeometry(polyline, elevationProfile *string) (json.RawMessage, int, error) {
	if polyline == nil {
		return nil, 0, fmt.Errorf("route has no polyline")
	}
	return decodeRouteGeometry(*polyline, elevationProfile)
}

func mappedRouteSource(value string) string {
	switch strings.ToUpper(value) {
	case "GPX":
		return "gpx"
	case "EXTERNAL_LINK":
		return "external"
	case "NONE":
		return "none"
	default:
		return "drawn"
	}
}

func nullableJSON(value json.RawMessage) any {
	if len(value) == 0 || string(value) == "null" {
		return nil
	}
	return value
}

func max(preferred *int, fallback int) int {
	if preferred != nil && *preferred >= 0 {
		return *preferred
	}
	if fallback < 0 {
		return 0
	}
	return fallback
}

func (worker *importer) importSchedules(ctx context.Context) error {
	for _, item := range worker.data.Schedules {
		active := item.Active && item.DeletedAt == nil
		startTime, err := normalizedScheduleTime(item.StartTime, active)
		if err != nil {
			return fmt.Errorf("import legacy schedule %d: %w", item.ID, err)
		}
		routeID, err := worker.importEmbeddedRoute(ctx, "schedule-route", item.ID, item.RideID,
			routeName(item.Name), item.RideTypes, item.SourceType, item.Polyline, item.Waypoints,
			item.ElevationProfile, item.Annotations, item.Alternatives, item.DistanceKM,
			item.ElevationGainM, item.ElevationLossM, item.ExternalURL, item.CreatedAt, item.UpdatedAt)
		if err != nil {
			return fmt.Errorf("import route for legacy schedule %d: %w", item.ID, err)
		}
		worker.scheduleRouteIDs[item.ID] = routeID
		weeks := make([]int16, len(item.WeeksOfMonth))
		for index, week := range item.WeeksOfMonth {
			weeks[index] = int16(week)
		}
		if _, err := worker.tx.Exec(ctx, `
			INSERT INTO ride_schedules (
			  id, ride_id, route_id, name, day_of_week, weeks_of_month, starts_on, ends_on,
			  start_time, timezone, active, meetup_name, meetup_address, meetup_latitude,
			  meetup_longitude, ride_types, drop_policy, pace_kmh, distance_km, elevation_m,
			  notes, created_at, updated_at, deleted_at
			) VALUES (
			  $1, $2, NULLIF($3, '')::uuid, $4, $5, $6, $7, $8, NULLIF($9, '')::time, $10, $11,
			  $12, '', $13, $14, $15, $16, $17, $18, $19, '', $20, $21, $22
			)
		`, stableID("schedule", item.ID), stableID("ride", item.RideID), routeID,
			strings.TrimSpace(item.Name), item.DayOfWeek, weeks, item.StartsOn, item.EndsOn,
			startTime, defaultTimezone, active, value(item.MeetupName), coordinatePair(item.MeetupLatitude, item.MeetupLongitude, true),
			coordinatePair(item.MeetupLatitude, item.MeetupLongitude, false), mappedRideTypes(item.RideTypes),
			mappedPolicy(item.DropPolicy), floatPointer(item.PaceKMH), floatPointer(item.DistanceKM),
			item.ElevationM, item.CreatedAt, item.UpdatedAt, item.DeletedAt); err != nil {
			return fmt.Errorf("import legacy schedule %d: %w", item.ID, err)
		}
		worker.summary.Schedules++
	}
	return nil
}

func (worker *importer) importEmbeddedRoute(
	ctx context.Context,
	kind string,
	legacyID int,
	legacyRideID int,
	name string,
	rideTypes []string,
	sourceType string,
	polyline *string,
	waypoints *string,
	elevationProfile *string,
	annotations json.RawMessage,
	alternatives json.RawMessage,
	distanceKM *int,
	elevationGainM *int,
	elevationLossM *int,
	externalURL *string,
	createdAt time.Time,
	updatedAt time.Time,
) (string, error) {
	if (polyline == nil || strings.TrimSpace(*polyline) == "") &&
		!strings.EqualFold(sourceType, "EXTERNAL_LINK") && strings.TrimSpace(value(externalURL)) == "" {
		return "", nil
	}
	geometry, measuredDistance, geometryErr := routeGeometry(polyline, elevationProfile)
	if geometryErr != nil {
		geometry = nil
		measuredDistance = 0
	}
	distance := measuredDistance
	if distanceKM != nil && *distanceKM > 0 {
		distance = *distanceKM * 1000
	}
	ownerID, err := worker.ownerID(ctx, legacyRideID)
	if err != nil {
		return "", err
	}
	routeID := stableID(kind, legacyID)
	if _, err := worker.tx.Exec(ctx, `
		INSERT INTO saved_routes (
		  id, ride_id, created_by, name, ride_type, source_type, geometry,
		  distance_m, elevation_gain_m, encoded_polyline, encoded_waypoints,
		  encoded_elevation_profile, annotations, alternatives, elevation_loss_m,
		  external_url, created_at, updated_at
		) VALUES (
		  $1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12,
		  $13::jsonb, $14::jsonb, $15, $16, $17, $18
		)
	`, routeID, stableID("ride", legacyRideID), ownerID, name, primaryRideType(rideTypes),
		mappedRouteSource(sourceType), geometry, distance, max(elevationGainM, 0), polyline, waypoints,
		elevationProfile, nullableJSON(annotations), nullableJSON(alternatives), elevationLossM,
		externalURL, createdAt, updatedAt); err != nil {
		return "", err
	}
	worker.summary.SavedRoutes++
	return routeID, nil
}

func routeName(name string) string {
	runes := []rune(strings.TrimSpace(name) + " route")
	if len(runes) > 100 {
		runes = runes[:100]
	}
	return string(runes)
}

func floatPointer(value *int) *float64 {
	if value == nil {
		return nil
	}
	converted := float64(*value)
	return &converted
}

func coordinatePair(latitude, longitude *float64, wantLatitude bool) *float64 {
	if latitude == nil || longitude == nil {
		return nil
	}
	if wantLatitude {
		return latitude
	}
	return longitude
}

func (worker *importer) materializeSchedules(ctx context.Context) error {
	_, err := worker.tx.Exec(ctx, `
		WITH candidates AS (
			SELECT schedules.*, day::date AS occurrence_date
			FROM ride_schedules schedules
			CROSS JOIN LATERAL generate_series(
				GREATEST(CURRENT_DATE, COALESCE(schedules.starts_on, CURRENT_DATE)),
				LEAST((CURRENT_DATE + INTERVAL '18 months')::date,
				      COALESCE(schedules.ends_on, (CURRENT_DATE + INTERVAL '18 months')::date)),
				INTERVAL '1 day'
			) day
			WHERE schedules.active AND schedules.start_time IS NOT NULL AND schedules.deleted_at IS NULL
			  AND EXTRACT(DOW FROM day)::int = schedules.day_of_week
			  AND (cardinality(schedules.weeks_of_month) = 0
			       OR (((EXTRACT(DAY FROM day)::int - 1) / 7) + 1) = ANY(schedules.weeks_of_month))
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
	`)
	if err != nil {
		return fmt.Errorf("materialize imported schedules: %w", err)
	}
	return nil
}

func (worker *importer) importOccurrences(ctx context.Context) error {
	for _, item := range worker.data.Occurrences {
		schedule, exists := worker.scheduleByID[item.ScheduleID]
		if !exists {
			return fmt.Errorf("legacy occurrence %d references missing schedule %d", item.ID, item.ScheduleID)
		}
		name := "One-off ride"
		if item.Name != nil && strings.TrimSpace(*item.Name) != "" {
			name = strings.TrimSpace(*item.Name)
		} else if item.Inherits {
			name = strings.TrimSpace(schedule.Name)
		}
		startSource := item.StartTime
		if startSource == nil && item.Inherits {
			startSource = schedule.StartTime
		}
		startTime, err := normalizedTime(startSource)
		if err != nil {
			return fmt.Errorf("import legacy occurrence %d: %w", item.ID, err)
		}

		routeID := ""
		if item.Polyline != nil && strings.TrimSpace(*item.Polyline) != "" {
			sourceType := valueOr(item.SourceType, "DRAWN")
			routeID, err = worker.importEmbeddedRoute(ctx, "occurrence-route", item.ID, schedule.RideID,
				routeName(name), schedule.RideTypes, sourceType, item.Polyline, item.Waypoints,
				item.ElevationProfile, item.Annotations, item.Alternatives, item.DistanceKM,
				item.ElevationGainM, item.ElevationLossM, item.ExternalURL, item.CreatedAt, item.UpdatedAt)
			if err != nil {
				return fmt.Errorf("import route for legacy occurrence %d: %w", item.ID, err)
			}
		} else if item.SourceType != nil && strings.EqualFold(*item.SourceType, "EXTERNAL_LINK") {
			routeID, err = worker.importEmbeddedRoute(ctx, "occurrence-route", item.ID, schedule.RideID,
				routeName(name), schedule.RideTypes, *item.SourceType, item.Polyline, item.Waypoints,
				item.ElevationProfile, item.Annotations, item.Alternatives, item.DistanceKM,
				item.ElevationGainM, item.ElevationLossM, item.ExternalURL, item.CreatedAt, item.UpdatedAt)
			if err != nil {
				return fmt.Errorf("import external route for legacy occurrence %d: %w", item.ID, err)
			}
		} else if item.SourceType == nil && item.Inherits {
			routeID = worker.scheduleRouteIDs[item.ScheduleID]
		}

		meetupName := ""
		if item.MeetupName != nil {
			meetupName = value(item.MeetupName)
		} else if item.Inherits {
			meetupName = value(schedule.MeetupName)
		}
		latitude, longitude := occurrenceCoordinates(item, schedule)
		pace := effectiveInt(item.PaceKMH, schedule.PaceKMH, item.Inherits)
		distance := effectiveInt(item.DistanceKM, schedule.DistanceKM, item.Inherits)
		elevation := effectiveInt(item.ElevationM, schedule.ElevationM, item.Inherits)

		if _, err := worker.tx.Exec(ctx, `
			INSERT INTO ride_dates (
			  id, ride_id, route_id, schedule_id, inherits_schedule, ride_date, name,
			  start_time, timezone, status, meetup_name, meetup_address, meetup_latitude,
			  meetup_longitude, ride_types, drop_policy, pace_kmh, distance_km, elevation_m,
			  notes, created_at, updated_at
			) VALUES (
			  $1, $2, NULLIF($3, '')::uuid, $4, $5, $6, $7, $8::time, $9, $10,
			  $11, '', $12, $13, $14, $15, $16, $17, $18, $19, $20, $21
			)
			ON CONFLICT (schedule_id, ride_date)
			WHERE schedule_id IS NOT NULL AND deleted_at IS NULL
			DO UPDATE SET
			  route_id = EXCLUDED.route_id,
			  inherits_schedule = EXCLUDED.inherits_schedule,
			  name = EXCLUDED.name,
			  start_time = EXCLUDED.start_time,
			  timezone = EXCLUDED.timezone,
			  status = EXCLUDED.status,
			  meetup_name = EXCLUDED.meetup_name,
			  meetup_address = EXCLUDED.meetup_address,
			  meetup_latitude = EXCLUDED.meetup_latitude,
			  meetup_longitude = EXCLUDED.meetup_longitude,
			  ride_types = EXCLUDED.ride_types,
			  drop_policy = EXCLUDED.drop_policy,
			  pace_kmh = EXCLUDED.pace_kmh,
			  distance_km = EXCLUDED.distance_km,
			  elevation_m = EXCLUDED.elevation_m,
			  notes = EXCLUDED.notes,
			  updated_at = EXCLUDED.updated_at
		`, stableID("occurrence", item.ID), stableID("ride", schedule.RideID), routeID,
			stableID("schedule", item.ScheduleID), item.Inherits, item.Date, name, startTime,
			defaultTimezone, mappedStatus(item.Status), meetupName, latitude, longitude,
			mappedRideTypes(schedule.RideTypes), mappedPolicy(schedule.DropPolicy), floatPointer(pace),
			floatPointer(distance), elevation, value(item.Notes), item.CreatedAt, item.UpdatedAt); err != nil {
			return fmt.Errorf("import legacy occurrence %d: %w", item.ID, err)
		}
		worker.summary.OccurrenceOverrides++
	}
	return nil
}

func effectiveInt(override, fallback *int, inherits bool) *int {
	if override != nil {
		return override
	}
	if inherits {
		return fallback
	}
	return nil
}

func occurrenceCoordinates(item legacyOccurrence, schedule legacySchedule) (*float64, *float64) {
	if item.MeetupLatitude != nil && item.MeetupLongitude != nil {
		return item.MeetupLatitude, item.MeetupLongitude
	}
	if item.Polyline != nil {
		geometry, _, err := decodePolyline(*item.Polyline)
		if err == nil {
			var coordinates [][]float64
			if json.Unmarshal(geometry, &coordinates) == nil && len(coordinates) > 0 && len(coordinates[0]) >= 2 {
				latitude, longitude := coordinates[0][1], coordinates[0][0]
				return &latitude, &longitude
			}
		}
	}
	if item.Inherits {
		return coordinatePair(schedule.MeetupLatitude, schedule.MeetupLongitude, true),
			coordinatePair(schedule.MeetupLatitude, schedule.MeetupLongitude, false)
	}
	return nil, nil
}

func (worker *importer) importLinks(ctx context.Context) error {
	for _, item := range worker.data.Links {
		if _, err := worker.tx.Exec(ctx, `
			INSERT INTO ride_links (
			  id, ride_id, label, url, link_type, required, sort_order
			) VALUES ($1, $2, $3, $4, $5, $6, $7)
		`, stableID("ride-link", item.ID), stableID("ride", item.RideID), strings.TrimSpace(item.Label),
			strings.TrimSpace(item.URL), mappedLinkType(item.Type), item.Required, item.SortOrder); err != nil {
			return fmt.Errorf("import legacy ride link %d: %w", item.ID, err)
		}
		worker.summary.Links++
	}
	return nil
}

func (worker *importer) importPlaces(ctx context.Context) error {
	for _, item := range worker.data.Places {
		category, supported := mappedPlaceType(item.Type)
		if !supported {
			worker.summary.SkippedBikeShare++
			continue
		}
		if _, err := worker.tx.Exec(ctx, `
			INSERT INTO cycling_places (
			  id, category, name, address, city, website_url, latitude, longitude,
			  source, source_id, active, created_at, updated_at, deleted_at
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'legacy', $9, $10, $11, $12, $13)
		`, stableID("place", item.ID), category, strings.TrimSpace(item.Name), value(item.Address),
			value(item.City), value(item.Website), item.Latitude, item.Longitude, item.Slug,
			item.Active && item.DeletedAt == nil, item.CreatedAt, item.UpdatedAt, item.DeletedAt); err != nil {
			return fmt.Errorf("import legacy cycling place %d: %w", item.ID, err)
		}
		worker.summary.Places++
	}
	return nil
}

func (worker *importer) importMapDefaults(ctx context.Context) error {
	if worker.data.MapDefaults == nil {
		return nil
	}
	item := safeMapDefaults(*worker.data.MapDefaults)
	if _, err := worker.tx.Exec(ctx, `
		UPDATE map_defaults
		SET style = $1, dimension = $2, light_preset = $3, updated_at = $4
		WHERE singleton
	`, item.Style, item.Dimension, item.LightPreset, item.UpdatedAt); err != nil {
		return fmt.Errorf("import legacy map defaults: %w", err)
	}
	return nil
}
