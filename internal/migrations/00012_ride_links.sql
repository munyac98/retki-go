-- +goose Up
CREATE TABLE ride_links (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_id uuid NOT NULL REFERENCES rides (id) ON DELETE CASCADE,
    label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 100),
    url text NOT NULL CHECK (char_length(url) BETWEEN 1 AND 1000),
    link_type text NOT NULL DEFAULT 'update'
        CHECK (link_type IN ('update', 'waiver', 'registration', 'membership')),
    required boolean NOT NULL DEFAULT false,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ride_links_ride_order_idx ON ride_links (ride_id, sort_order, id);

-- +goose Down
DROP TABLE ride_links;
