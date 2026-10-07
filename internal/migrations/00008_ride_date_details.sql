-- +goose Up
ALTER TABLE ride_dates
    ADD COLUMN ride_types text[] NOT NULL DEFAULT ARRAY['road']::text[],
    ADD COLUMN drop_policy text NOT NULL DEFAULT 'regroup',
    ADD COLUMN pace_kmh numeric(5, 1),
    ADD COLUMN distance_km numeric(7, 2),
    ADD COLUMN elevation_m integer,
    ADD COLUMN meetup_latitude double precision,
    ADD COLUMN meetup_longitude double precision;

ALTER TABLE ride_dates
    ADD CONSTRAINT ride_dates_ride_types_check CHECK (
        cardinality(ride_types) BETWEEN 1 AND 3
        AND ride_types <@ ARRAY['road', 'gravel', 'mountain_bike']::text[]
    ),
    ADD CONSTRAINT ride_dates_drop_policy_check
        CHECK (drop_policy IN ('no_drop', 'regroup', 'drop')),
    ADD CONSTRAINT ride_dates_pace_kmh_check
        CHECK (pace_kmh IS NULL OR (pace_kmh > 0 AND pace_kmh <= 100)),
    ADD CONSTRAINT ride_dates_distance_km_check
        CHECK (distance_km IS NULL OR (distance_km > 0 AND distance_km <= 1000)),
    ADD CONSTRAINT ride_dates_elevation_m_check
        CHECK (elevation_m IS NULL OR (elevation_m >= 0 AND elevation_m <= 30000)),
    ADD CONSTRAINT ride_dates_meetup_latitude_check
        CHECK (meetup_latitude IS NULL OR meetup_latitude BETWEEN -90 AND 90),
    ADD CONSTRAINT ride_dates_meetup_longitude_check
        CHECK (meetup_longitude IS NULL OR meetup_longitude BETWEEN -180 AND 180),
    ADD CONSTRAINT ride_dates_meetup_coordinates_check
        CHECK ((meetup_latitude IS NULL) = (meetup_longitude IS NULL));

CREATE INDEX ride_dates_ride_types_idx
    ON ride_dates USING gin (ride_types)
    WHERE status = 'scheduled' AND deleted_at IS NULL;

-- +goose Down
DROP INDEX ride_dates_ride_types_idx;
ALTER TABLE ride_dates
    DROP CONSTRAINT ride_dates_meetup_coordinates_check,
    DROP CONSTRAINT ride_dates_meetup_longitude_check,
    DROP CONSTRAINT ride_dates_meetup_latitude_check,
    DROP CONSTRAINT ride_dates_elevation_m_check,
    DROP CONSTRAINT ride_dates_distance_km_check,
    DROP CONSTRAINT ride_dates_pace_kmh_check,
    DROP CONSTRAINT ride_dates_drop_policy_check,
    DROP CONSTRAINT ride_dates_ride_types_check,
    DROP COLUMN meetup_longitude,
    DROP COLUMN meetup_latitude,
    DROP COLUMN elevation_m,
    DROP COLUMN distance_km,
    DROP COLUMN pace_kmh,
    DROP COLUMN drop_policy,
    DROP COLUMN ride_types;
