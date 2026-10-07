-- +goose Up
CREATE TABLE legacy_import_runs (
    source_fingerprint text PRIMARY KEY CHECK (char_length(source_fingerprint) = 64),
    summary jsonb NOT NULL CHECK (jsonb_typeof(summary) = 'object'),
    completed_at timestamptz NOT NULL DEFAULT now()
);

-- +goose Down
DROP TABLE legacy_import_runs;
