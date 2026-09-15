-- +goose Up
CREATE TABLE rides (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES users (id),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    slug text NOT NULL CHECK (char_length(slug) BETWEEN 1 AND 120),
    city text NOT NULL DEFAULT '' CHECK (char_length(city) <= 100),
    description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
    visibility text NOT NULL DEFAULT 'private'
        CHECK (visibility IN ('public', 'unlisted', 'private')),
    published_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);

CREATE UNIQUE INDEX rides_slug_unique ON rides (lower(slug)) WHERE deleted_at IS NULL;
CREATE INDEX rides_owner_updated_idx ON rides (owner_id, updated_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX rides_public_idx ON rides (updated_at DESC)
    WHERE visibility = 'public' AND published_at IS NOT NULL AND deleted_at IS NULL;

CREATE TABLE ride_managers (
    ride_id uuid NOT NULL REFERENCES rides (id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (ride_id, user_id)
);

CREATE INDEX ride_managers_user_idx ON ride_managers (user_id, ride_id);

-- +goose Down
DROP TABLE ride_managers;
DROP TABLE rides;
