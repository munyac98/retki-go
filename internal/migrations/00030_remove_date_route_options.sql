-- +goose Up
-- A date has one route. Named alternatives live inside the saved route document.
-- This retired join table has no readers in the application.
DROP TABLE ride_date_route_options;

-- +goose Down
-- Recreates the obsolete table empty; a backup is needed to restore old assignments.
CREATE TABLE ride_date_route_options (
    ride_date_id uuid NOT NULL REFERENCES ride_dates (id) ON DELETE CASCADE,
    route_id uuid NOT NULL REFERENCES saved_routes (id) ON DELETE CASCADE,
    sort_order smallint NOT NULL CHECK (sort_order BETWEEN 1 AND 5),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (ride_date_id, route_id),
    UNIQUE (ride_date_id, sort_order)
);

CREATE INDEX ride_date_route_options_route_idx
    ON ride_date_route_options (route_id, ride_date_id);

