-- +goose Up
-- +goose NO TRANSACTION
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX CONCURRENTLY IF NOT EXISTS login_codes_active_email_created_idx
    ON login_codes (lower(email), created_at DESC)
    WHERE consumed_at IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS rides_public_name_idx
    ON rides (lower(name), id)
    WHERE visibility = 'public' AND published_at IS NOT NULL AND deleted_at IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS cycling_places_public_name_idx
    ON cycling_places (lower(name), id)
    WHERE active AND deleted_at IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS cycling_places_public_search_idx
    ON cycling_places
    USING gin ((name || ' ' || city || ' ' || address) gin_trgm_ops)
    WHERE active AND deleted_at IS NULL;

-- +goose Down
DROP INDEX CONCURRENTLY IF EXISTS cycling_places_public_search_idx;
DROP INDEX CONCURRENTLY IF EXISTS cycling_places_public_name_idx;
DROP INDEX CONCURRENTLY IF EXISTS rides_public_name_idx;
DROP INDEX CONCURRENTLY IF EXISTS login_codes_active_email_created_idx;
