-- +goose Up
ALTER TABLE ride_schedules
    ALTER COLUMN start_time DROP NOT NULL,
    ADD CONSTRAINT ride_schedules_active_start_time_check
        CHECK (NOT active OR start_time IS NOT NULL);

-- +goose Down
ALTER TABLE ride_schedules
    DROP CONSTRAINT ride_schedules_active_start_time_check;
UPDATE ride_schedules SET start_time = '00:00'::time WHERE start_time IS NULL;
ALTER TABLE ride_schedules ALTER COLUMN start_time SET NOT NULL;
