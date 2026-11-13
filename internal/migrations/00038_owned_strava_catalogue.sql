-- +goose Up
-- Cached metadata predates ownership filtering. Rebuild it on the next refresh;
-- saved routes, source associations and durable jobs are unaffected.
DELETE FROM strava_catalogue;

-- +goose Down
-- Temporary provider metadata is repopulated through discovery.
SELECT 1;
