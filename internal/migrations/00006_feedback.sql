-- +goose Up
CREATE TABLE feedback_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES users (id) ON DELETE SET NULL,
    email text CHECK (email IS NULL OR char_length(email) <= 254),
    category text NOT NULL CHECK (category IN ('general', 'incorrect_listing', 'problem')),
    message text NOT NULL CHECK (char_length(message) BETWEEN 10 AND 2000),
    page_path text NOT NULL DEFAULT '' CHECK (char_length(page_path) <= 500),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX feedback_messages_created_idx ON feedback_messages (created_at DESC, id DESC);

-- +goose Down
DROP TABLE feedback_messages;
