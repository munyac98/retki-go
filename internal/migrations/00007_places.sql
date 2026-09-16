-- +goose Up
CREATE TABLE cycling_places (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    category text NOT NULL CHECK (category IN ('cafe', 'bike_shop', 'repair_station')),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 150),
    address text NOT NULL DEFAULT '' CHECK (char_length(address) <= 300),
    city text NOT NULL DEFAULT '' CHECK (char_length(city) <= 100),
    website_url text NOT NULL DEFAULT '' CHECK (char_length(website_url) <= 500),
    latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    source text NOT NULL DEFAULT 'manual' CHECK (char_length(source) BETWEEN 1 AND 50),
    source_id text NOT NULL DEFAULT '' CHECK (char_length(source_id) <= 200),
    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);

CREATE UNIQUE INDEX cycling_places_source_unique
    ON cycling_places (source, source_id)
    WHERE source_id <> '' AND deleted_at IS NULL;
CREATE INDEX cycling_places_public_category_idx
    ON cycling_places (category, lower(name), id)
    WHERE active AND deleted_at IS NULL;
CREATE INDEX cycling_places_public_city_idx
    ON cycling_places (lower(city), id)
    WHERE active AND deleted_at IS NULL;

-- +goose Down
DROP TABLE cycling_places;
