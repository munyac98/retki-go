-- +goose Up
-- Leased slots bound processing across Go instances without holding a database
-- connection or advisory lock during provider downloads.
CREATE TABLE sync_worker_slots (
 id smallint PRIMARY KEY CHECK (id BETWEEN 1 AND 8),
 job_id uuid REFERENCES sync_jobs(id) ON DELETE SET NULL,
 lease_token uuid,
 lease_until timestamptz
);
INSERT INTO sync_worker_slots(id) SELECT generate_series(1,8);
-- +goose Down
DROP TABLE sync_worker_slots;
