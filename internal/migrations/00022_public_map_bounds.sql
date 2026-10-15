-- +goose Up
-- +goose NO TRANSACTION
CREATE INDEX CONCURRENTLY IF NOT EXISTS ride_dates_public_map_bounds_idx
    ON ride_dates (meetup_latitude, meetup_longitude, ride_date)
    WHERE status = 'scheduled' AND deleted_at IS NULL
      AND meetup_latitude IS NOT NULL AND meetup_longitude IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS cycling_places_public_map_bounds_idx
    ON cycling_places (latitude, longitude)
    WHERE active AND deleted_at IS NULL;

-- +goose Down
DROP INDEX CONCURRENTLY IF EXISTS cycling_places_public_map_bounds_idx;
DROP INDEX CONCURRENTLY IF EXISTS ride_dates_public_map_bounds_idx;
