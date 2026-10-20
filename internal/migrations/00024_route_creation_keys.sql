-- +goose Up
ALTER TABLE saved_routes ADD COLUMN creation_key uuid, ADD COLUMN creation_digest text;
CREATE UNIQUE INDEX saved_route_creation_key ON saved_routes(created_by, creation_key);
-- +goose Down
DROP INDEX saved_route_creation_key;
ALTER TABLE saved_routes DROP COLUMN creation_key, DROP COLUMN creation_digest;
