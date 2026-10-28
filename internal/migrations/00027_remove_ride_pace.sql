-- +goose Up
-- Pace is organizer-written text in descriptions/notes, not a structured metric.
-- Existing descriptions and notes are unchanged.
ALTER TABLE ride_dates DROP COLUMN pace_kmh;
ALTER TABLE ride_schedules DROP COLUMN pace_kmh;

-- +goose Down
ALTER TABLE ride_dates ADD COLUMN pace_kmh numeric(5, 1)
    CONSTRAINT ride_dates_pace_kmh_check CHECK (pace_kmh IS NULL OR (pace_kmh > 0 AND pace_kmh <= 100));
ALTER TABLE ride_schedules ADD COLUMN pace_kmh numeric(5, 1)
    CHECK (pace_kmh IS NULL OR (pace_kmh > 0 AND pace_kmh <= 100));
