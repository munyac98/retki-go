-- +goose Up
CREATE TABLE saved_routes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_id uuid NOT NULL REFERENCES rides (id) ON DELETE CASCADE,
    created_by uuid NOT NULL REFERENCES users (id),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    ride_type text NOT NULL CHECK (ride_type IN ('road', 'gravel', 'mountain_bike')),
    source_type text NOT NULL CHECK (source_type IN ('gpx', 'drawn')),
    geometry jsonb NOT NULL CHECK (jsonb_typeof(geometry) = 'array'),
    distance_m integer NOT NULL CHECK (distance_m >= 0),
    elevation_gain_m integer NOT NULL CHECK (elevation_gain_m >= 0),
    original_filename text CHECK (original_filename IS NULL OR char_length(original_filename) <= 255),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);

CREATE INDEX saved_routes_ride_name_idx
    ON saved_routes (ride_id, lower(name), id) WHERE deleted_at IS NULL;

ALTER TABLE ride_dates
    ADD COLUMN route_id uuid REFERENCES saved_routes (id) ON DELETE SET NULL;

CREATE INDEX ride_dates_route_idx ON ride_dates (route_id) WHERE route_id IS NOT NULL;

-- +goose Down
ALTER TABLE ride_dates DROP COLUMN route_id;
DROP TABLE saved_routes;
