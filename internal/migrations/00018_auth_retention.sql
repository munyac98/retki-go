-- +goose Up
CREATE INDEX login_codes_consumed_idx ON login_codes (consumed_at) WHERE consumed_at IS NOT NULL;
CREATE INDEX sessions_revoked_idx ON sessions (revoked_at) WHERE revoked_at IS NOT NULL;

-- +goose Down
DROP INDEX sessions_revoked_idx;
DROP INDEX login_codes_consumed_idx;
