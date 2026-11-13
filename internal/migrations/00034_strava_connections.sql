-- +goose Up
CREATE TABLE strava_connections (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 athlete_id bigint NOT NULL UNIQUE CHECK (athlete_id > 0),
 encrypted_tokens bytea NOT NULL,
 subscriber boolean,
 checked_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE strava_oauth_states (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 state_hash bytea NOT NULL CHECK (octet_length(state_hash) = 32),
 expires_at timestamptz NOT NULL
);

-- +goose Down
DROP TABLE strava_oauth_states;
DROP TABLE strava_connections;
