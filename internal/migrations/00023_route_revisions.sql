-- +goose Up
ALTER TABLE saved_routes ADD COLUMN revision bigint NOT NULL DEFAULT 1;
-- +goose StatementBegin
CREATE FUNCTION bump_saved_route_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 NEW.revision := OLD.revision + 1;
 RETURN NEW;
END;
$$;
-- +goose StatementEnd
CREATE TRIGGER saved_route_revision BEFORE UPDATE ON saved_routes
FOR EACH ROW EXECUTE FUNCTION bump_saved_route_revision();

-- +goose Down
DROP TRIGGER saved_route_revision ON saved_routes;
DROP FUNCTION bump_saved_route_revision();
ALTER TABLE saved_routes DROP COLUMN revision;
