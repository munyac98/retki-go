-- +goose Up
ALTER TABLE strava_connections ADD COLUMN granted_scope text NOT NULL DEFAULT 'read';

-- +goose Down
ALTER TABLE strava_connections DROP COLUMN granted_scope;
