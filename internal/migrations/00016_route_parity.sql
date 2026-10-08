-- +goose Up
ALTER TABLE saved_routes
    ALTER COLUMN ride_id DROP NOT NULL,
    ALTER COLUMN geometry DROP NOT NULL,
    DROP CONSTRAINT saved_routes_source_type_check,
    DROP CONSTRAINT saved_routes_geometry_check,
    ADD COLUMN encoded_polyline text,
    ADD COLUMN encoded_waypoints text,
    ADD COLUMN encoded_elevation_profile text,
    ADD COLUMN annotations jsonb,
    ADD COLUMN alternatives jsonb,
    ADD COLUMN elevation_loss_m integer,
    ADD COLUMN external_url text;

ALTER TABLE saved_routes
    ADD CONSTRAINT saved_routes_source_type_check
        CHECK (source_type IN ('none', 'gpx', 'drawn', 'external')),
    ADD CONSTRAINT saved_routes_geometry_check
        CHECK (geometry IS NULL OR jsonb_typeof(geometry) = 'array'),
    ADD CONSTRAINT saved_routes_elevation_loss_check
        CHECK (elevation_loss_m IS NULL OR elevation_loss_m >= 0),
    ADD CONSTRAINT saved_routes_external_url_check
        CHECK (external_url IS NULL OR char_length(external_url) <= 1000);

-- +goose Down
DELETE FROM saved_routes WHERE ride_id IS NULL OR geometry IS NULL OR source_type NOT IN ('gpx', 'drawn');
ALTER TABLE saved_routes
    DROP CONSTRAINT saved_routes_external_url_check,
    DROP CONSTRAINT saved_routes_elevation_loss_check,
    DROP CONSTRAINT saved_routes_geometry_check,
    DROP CONSTRAINT saved_routes_source_type_check,
    DROP COLUMN external_url,
    DROP COLUMN elevation_loss_m,
    DROP COLUMN alternatives,
    DROP COLUMN annotations,
    DROP COLUMN encoded_elevation_profile,
    DROP COLUMN encoded_waypoints,
    DROP COLUMN encoded_polyline,
    ALTER COLUMN geometry SET NOT NULL,
    ALTER COLUMN ride_id SET NOT NULL,
    ADD CONSTRAINT saved_routes_source_type_check CHECK (source_type IN ('gpx', 'drawn')),
    ADD CONSTRAINT saved_routes_geometry_check CHECK (jsonb_typeof(geometry) = 'array');
