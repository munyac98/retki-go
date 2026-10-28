-- +goose Up
-- Keep metadata lists independent of potentially large, TOASTed mapper graphs.
-- The database derives this cache on every write, including legacy/API writes.
ALTER TABLE saved_routes ADD COLUMN variant_count integer GENERATED ALWAYS AS (
    CASE WHEN jsonb_typeof(alternatives->'variants') = 'array'
        THEN jsonb_array_length(alternatives->'variants') ELSE 0 END
) STORED;

-- +goose Down
ALTER TABLE saved_routes DROP COLUMN variant_count;
