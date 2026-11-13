-- +goose Up
ALTER TABLE strava_connections ADD COLUMN generation uuid NOT NULL DEFAULT gen_random_uuid();
CREATE TABLE sync_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 application_id text NOT NULL,
 provider text NOT NULL DEFAULT 'strava' CHECK (provider='strava'),
 account_id bigint NOT NULL,
 connection_generation uuid NOT NULL,
 mode text NOT NULL CHECK (mode IN ('all','selected','catalogue')),
 selection_digest text NOT NULL,
 state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','running','retrying','waiting','reconnect','completed','failed','cancelled')),
 discovery_page integer NOT NULL DEFAULT 1 CHECK (discovery_page > 0),
 discovery_done boolean NOT NULL DEFAULT false,
 discovery_attempts integer NOT NULL DEFAULT 0,
 discovered integer NOT NULL DEFAULT 0,
 cancel_requested boolean NOT NULL DEFAULT false,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 error_code text NOT NULL DEFAULT '',
 error_message text NOT NULL DEFAULT '',
 lease_token uuid,
 lease_until timestamptz,
 version bigint NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 last_worked_at timestamptz NOT NULL DEFAULT '-infinity',
 finished_at timestamptz,
 acknowledged_at timestamptz
);
CREATE UNIQUE INDEX sync_jobs_one_active_account ON sync_jobs(owner_id,provider,account_id) WHERE finished_at IS NULL;
CREATE INDEX sync_jobs_due ON sync_jobs(next_attempt_at,last_worked_at) WHERE finished_at IS NULL AND state <> 'reconnect';
CREATE TABLE sync_job_items (
 job_id uuid NOT NULL REFERENCES sync_jobs(id) ON DELETE CASCADE,
 source_id bigint NOT NULL CHECK (source_id > 0),
 state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','running','retrying','imported','skipped','failed','cancelled')),
 attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 error_code text NOT NULL DEFAULT '',
 error_message text NOT NULL DEFAULT '',
 route_id uuid REFERENCES routes(id),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(job_id,source_id)
);
CREATE INDEX sync_job_items_due ON sync_job_items(job_id,next_attempt_at,source_id) WHERE state IN ('queued','retrying','running');
CREATE TABLE route_sources (
 owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 provider text NOT NULL,
 account_id text NOT NULL,
 source_id text NOT NULL,
 route_id uuid NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
 imported_at timestamptz NOT NULL DEFAULT now(),
 checked_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(owner_id,provider,account_id,source_id),
 UNIQUE(route_id,provider,account_id,source_id)
);
CREATE INDEX route_sources_route ON route_sources(route_id);
CREATE TABLE sync_events (
 job_id uuid NOT NULL REFERENCES sync_jobs(id) ON DELETE CASCADE,
 version bigint NOT NULL,
 event_type text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(job_id,version)
);
CREATE TABLE strava_catalogue (
 owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 account_id bigint NOT NULL,
 source_id bigint NOT NULL,
 name text NOT NULL,
 distance double precision NOT NULL,
 gain double precision NOT NULL,
 expires_at timestamptz NOT NULL,
 PRIMARY KEY(owner_id,account_id,source_id)
);
CREATE INDEX strava_catalogue_expiry ON strava_catalogue(expires_at);
CREATE TABLE provider_rate_limits (
 application_id text NOT NULL,
 budget text NOT NULL CHECK (budget IN ('overall_short','overall_day','read_short','read_day')),
 window_start timestamptz NOT NULL,
 reset_at timestamptz NOT NULL,
 allowance integer NOT NULL CHECK (allowance > 0),
 used integer NOT NULL DEFAULT 0 CHECK (used >= 0),
 in_flight integer NOT NULL DEFAULT 0 CHECK (in_flight >= 0),
 blocked_until timestamptz NOT NULL DEFAULT '-infinity',
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(application_id,budget)
);
-- +goose Down
DROP TABLE provider_rate_limits;
DROP TABLE strava_catalogue;
DROP TABLE sync_events;
DROP TABLE route_sources;
DROP TABLE sync_job_items;
DROP TABLE sync_jobs;
ALTER TABLE strava_connections DROP COLUMN generation;
