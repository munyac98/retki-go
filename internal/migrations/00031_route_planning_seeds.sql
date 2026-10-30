-- +goose Up
-- +goose NO TRANSACTION
CREATE INDEX CONCURRENTLY IF NOT EXISTS saved_routes_planning_start_idx
    ON saved_routes (ride_type, ((geometry->0->>1)::double precision),
                     ((geometry->0->>0)::double precision), distance_m)
    WHERE deleted_at IS NULL;

-- +goose Down
DROP INDEX CONCURRENTLY IF EXISTS saved_routes_planning_start_idx;
