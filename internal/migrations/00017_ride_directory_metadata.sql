-- +goose Up
ALTER TABLE rides
    ADD COLUMN tags text[] NOT NULL DEFAULT '{}',
    ADD COLUMN image_url text,
    ADD COLUMN units text NOT NULL DEFAULT 'metric'
        CHECK (units IN ('metric', 'imperial'));

ALTER TABLE rides
    ADD CONSTRAINT rides_image_url_check
        CHECK (image_url IS NULL OR char_length(image_url) <= 1000);

CREATE INDEX rides_tags_idx ON rides USING gin (tags) WHERE deleted_at IS NULL;

-- +goose Down
DROP INDEX rides_tags_idx;
ALTER TABLE rides
    DROP CONSTRAINT rides_image_url_check,
    DROP COLUMN units,
    DROP COLUMN image_url,
    DROP COLUMN tags;
