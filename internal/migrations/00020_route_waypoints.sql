-- +goose Up
ALTER TABLE saved_routes
    ADD COLUMN waypoints jsonb,
    ADD CONSTRAINT saved_routes_waypoints_check
        CHECK (waypoints IS NULL OR jsonb_typeof(waypoints) = 'array');

-- +goose Down
ALTER TABLE saved_routes
    DROP CONSTRAINT saved_routes_waypoints_check,
    DROP COLUMN waypoints;
