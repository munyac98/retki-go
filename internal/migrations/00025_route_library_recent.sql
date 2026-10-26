-- +goose Up
-- Match the library's bounded newest-first query without sorting all saved routes.
CREATE INDEX saved_routes_ride_recent_idx
    ON saved_routes (ride_id, created_at DESC, id DESC) WHERE deleted_at IS NULL;

-- +goose Down
DROP INDEX saved_routes_ride_recent_idx;
