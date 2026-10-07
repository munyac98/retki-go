-- +goose Up
-- +goose NO TRANSACTION
CREATE EXTENSION IF NOT EXISTS cube;
CREATE EXTENSION IF NOT EXISTS earthdistance;

CREATE INDEX CONCURRENTLY IF NOT EXISTS cycling_places_public_location_idx
    ON cycling_places
    USING gist (ll_to_earth(latitude, longitude))
    WHERE active AND deleted_at IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS rides_public_search_idx
    ON rides
    USING gin ((name || ' ' || city || ' ' || description) gin_trgm_ops)
    WHERE visibility = 'public' AND published_at IS NOT NULL AND deleted_at IS NULL;

-- +goose Down
DROP INDEX CONCURRENTLY IF EXISTS rides_public_search_idx;
DROP INDEX CONCURRENTLY IF EXISTS cycling_places_public_location_idx;
