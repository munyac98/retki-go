-- +goose Up
-- Ride ownership and platform administrator access replace shared management.
-- Retires grants/invitations only; rides, routes, dates and user accounts remain.
DROP TABLE ride_manager_invites;
DROP TABLE ride_managers;

-- +goose Down
-- Recreates empty tables; retired grants and invitations are not restored.
CREATE TABLE ride_managers (
    ride_id uuid NOT NULL REFERENCES rides (id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (ride_id, user_id)
);

CREATE INDEX ride_managers_user_idx ON ride_managers (user_id, ride_id);

CREATE TABLE ride_manager_invites (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_id uuid NOT NULL REFERENCES rides (id) ON DELETE CASCADE,
    email text NOT NULL,
    invited_by uuid NOT NULL REFERENCES users (id),
    accepted_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ride_manager_invites_pending_unique
    ON ride_manager_invites (ride_id, lower(email))
    WHERE accepted_at IS NULL;
CREATE INDEX ride_manager_invites_email_idx
    ON ride_manager_invites (lower(email), created_at DESC)
    WHERE accepted_at IS NULL;

