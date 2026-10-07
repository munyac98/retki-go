-- +goose Up
CREATE TABLE map_defaults (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    style text NOT NULL DEFAULT 'outdoors'
        CHECK (style IN ('streets', 'outdoors', 'light', 'dark', 'satellite')),
    dimension text NOT NULL DEFAULT '2d'
        CHECK (dimension IN ('2d', '3d')),
    light_preset text NOT NULL DEFAULT 'day'
        CHECK (light_preset IN ('day', 'dusk', 'night')),
    updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO map_defaults (singleton) VALUES (true);

-- +goose Down
DROP TABLE map_defaults;
