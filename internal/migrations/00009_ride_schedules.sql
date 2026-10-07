-- +goose Up
CREATE TABLE ride_schedules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_id uuid NOT NULL REFERENCES rides (id) ON DELETE CASCADE,
    route_id uuid REFERENCES saved_routes (id) ON DELETE SET NULL,
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    weeks_of_month smallint[] NOT NULL DEFAULT '{}',
    starts_on date,
    ends_on date,
    start_time time NOT NULL,
    timezone text NOT NULL CHECK (char_length(timezone) BETWEEN 1 AND 100),
    active boolean NOT NULL DEFAULT true,
    meetup_name text NOT NULL DEFAULT '' CHECK (char_length(meetup_name) <= 150),
    meetup_address text NOT NULL DEFAULT '' CHECK (char_length(meetup_address) <= 300),
    meetup_latitude double precision,
    meetup_longitude double precision,
    ride_types text[] NOT NULL DEFAULT ARRAY['road']::text[],
    drop_policy text NOT NULL DEFAULT 'regroup',
    pace_kmh numeric(5, 1),
    distance_km numeric(7, 2),
    elevation_m integer,
    notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz,
    CHECK (cardinality(weeks_of_month) <= 5 AND weeks_of_month <@ ARRAY[1, 2, 3, 4, 5]::smallint[]),
    CHECK (starts_on IS NULL OR ends_on IS NULL OR starts_on <= ends_on),
    CHECK (cardinality(ride_types) BETWEEN 1 AND 3
        AND ride_types <@ ARRAY['road', 'gravel', 'mountain_bike']::text[]),
    CHECK (drop_policy IN ('no_drop', 'regroup', 'drop')),
    CHECK (pace_kmh IS NULL OR (pace_kmh > 0 AND pace_kmh <= 100)),
    CHECK (distance_km IS NULL OR (distance_km > 0 AND distance_km <= 1000)),
    CHECK (elevation_m IS NULL OR (elevation_m >= 0 AND elevation_m <= 30000)),
    CHECK (meetup_latitude IS NULL OR meetup_latitude BETWEEN -90 AND 90),
    CHECK (meetup_longitude IS NULL OR meetup_longitude BETWEEN -180 AND 180),
    CHECK ((meetup_latitude IS NULL) = (meetup_longitude IS NULL))
);

CREATE INDEX ride_schedules_ride_idx
    ON ride_schedules (ride_id, day_of_week, start_time)
    WHERE deleted_at IS NULL;

ALTER TABLE ride_dates
    ADD COLUMN schedule_id uuid REFERENCES ride_schedules (id) ON DELETE SET NULL,
    ADD COLUMN inherits_schedule boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX ride_dates_schedule_date_idx
    ON ride_dates (schedule_id, ride_date)
    WHERE schedule_id IS NOT NULL AND deleted_at IS NULL;

-- +goose Down
DROP INDEX ride_dates_schedule_date_idx;
ALTER TABLE ride_dates
    DROP COLUMN inherits_schedule,
    DROP COLUMN schedule_id;
DROP TABLE ride_schedules;
