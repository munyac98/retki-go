-- +goose Up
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

-- +goose Down
DROP TABLE ride_manager_invites;
