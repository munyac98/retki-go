-- +goose Up
CREATE TABLE ride_dates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_id uuid NOT NULL REFERENCES rides (id) ON DELETE CASCADE,
    ride_date date NOT NULL,
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    start_time time NOT NULL,
    timezone text NOT NULL CHECK (char_length(timezone) BETWEEN 1 AND 100),
    status text NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'cancelled')),
    meetup_name text NOT NULL DEFAULT '' CHECK (char_length(meetup_name) <= 150),
    meetup_address text NOT NULL DEFAULT '' CHECK (char_length(meetup_address) <= 300),
    notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);

CREATE INDEX ride_dates_ride_date_idx
    ON ride_dates (ride_id, ride_date, start_time) WHERE deleted_at IS NULL;
CREATE INDEX ride_dates_public_calendar_idx
    ON ride_dates (ride_date, start_time, ride_id)
    WHERE status = 'scheduled' AND deleted_at IS NULL;

-- +goose Down
DROP TABLE ride_dates;
