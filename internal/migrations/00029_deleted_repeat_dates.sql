-- +goose Up
-- Explicitly deleted occurrences suppress regeneration when a repeat is edited or extended.
CREATE INDEX ride_dates_removed_occurrence_idx ON ride_dates (schedule_id, ride_date)
    WHERE schedule_id IS NOT NULL AND deleted_at IS NOT NULL AND NOT inherits_schedule;

-- +goose Down
DROP INDEX ride_dates_removed_occurrence_idx;
