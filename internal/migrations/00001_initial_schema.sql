-- +goose Up
-- Routes-only baseline: passwordless accounts plus a per-user route library.
-- +goose StatementBegin
CREATE FUNCTION public.bump_route_revision() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 NEW.revision := OLD.revision + 1;
 RETURN NEW;
END;
$$;
-- +goose StatementEnd

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT users_pkey PRIMARY KEY (id)
);

CREATE UNIQUE INDEX users_email_unique ON public.users USING btree (lower(email));

CREATE TABLE public.sessions (
    token_hash bytea NOT NULL,
    user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    expires_at timestamp with time zone NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT sessions_pkey PRIMARY KEY (token_hash),
    CONSTRAINT sessions_token_hash_check CHECK ((octet_length(token_hash) = 32))
);

CREATE INDEX sessions_expiry_idx ON public.sessions USING btree (expires_at) WHERE (revoked_at IS NULL);
CREATE INDEX sessions_revoked_idx ON public.sessions USING btree (revoked_at) WHERE (revoked_at IS NOT NULL);
CREATE INDEX sessions_user_expiry_idx ON public.sessions USING btree (user_id, expires_at DESC);

CREATE TABLE public.login_codes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    code_hash bytea NOT NULL,
    request_ip_hash bytea,
    attempt_count smallint DEFAULT 0 NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT login_codes_pkey PRIMARY KEY (id),
    CONSTRAINT login_codes_attempt_count_check CHECK ((attempt_count >= 0)),
    CONSTRAINT login_codes_code_hash_check CHECK ((octet_length(code_hash) = 32)),
    CONSTRAINT login_codes_request_ip_hash_check CHECK (((request_ip_hash IS NULL) OR (octet_length(request_ip_hash) = 32)))
);

CREATE INDEX login_codes_active_email_created_idx ON public.login_codes USING btree (lower(email), created_at DESC) WHERE (consumed_at IS NULL);
CREATE INDEX login_codes_consumed_idx ON public.login_codes USING btree (consumed_at) WHERE (consumed_at IS NOT NULL);
CREATE INDEX login_codes_email_created_idx ON public.login_codes USING btree (lower(email), created_at DESC);
CREATE INDEX login_codes_expiry_idx ON public.login_codes USING btree (expires_at);

CREATE TABLE public.routes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_id uuid NOT NULL REFERENCES public.users(id),
    name text NOT NULL,
    ride_type text NOT NULL,
    geometry jsonb,
    waypoints jsonb,
    annotations jsonb,
    alternatives jsonb,
    distance_m integer NOT NULL,
    elevation_gain_m integer NOT NULL,
    revision bigint DEFAULT 1 NOT NULL,
    creation_key uuid,
    creation_digest text,
    variant_count integer GENERATED ALWAYS AS (
CASE
    WHEN (jsonb_typeof((alternatives -> 'variants'::text)) = 'array'::text) THEN jsonb_array_length((alternatives -> 'variants'::text))
    ELSE 0
END) STORED,
    slug text,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT routes_pkey PRIMARY KEY (id),
    CONSTRAINT routes_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 100))),
    CONSTRAINT routes_ride_type_check CHECK ((ride_type = ANY (ARRAY['road'::text, 'gravel'::text, 'mountain_bike'::text]))),
    CONSTRAINT routes_geometry_check CHECK (((geometry IS NULL) OR (jsonb_typeof(geometry) = 'array'::text))),
    CONSTRAINT routes_waypoints_check CHECK (((waypoints IS NULL) OR (jsonb_typeof(waypoints) = 'array'::text))),
    CONSTRAINT routes_distance_m_check CHECK ((distance_m >= 0)),
    CONSTRAINT routes_elevation_gain_m_check CHECK ((elevation_gain_m >= 0))
);

CREATE INDEX routes_owner_recent_idx ON public.routes USING btree (owner_id, created_at DESC, id DESC) WHERE (deleted_at IS NULL);
CREATE INDEX routes_owner_name_idx ON public.routes USING btree (owner_id, lower(name), id) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX routes_creation_key ON public.routes USING btree (owner_id, creation_key);
CREATE UNIQUE INDEX routes_slug_unique ON public.routes USING btree (lower(slug)) WHERE ((deleted_at IS NULL) AND (slug IS NOT NULL));

-- Only content edits bump the optimistic-concurrency revision; publishing and
-- archiving leave it alone so an open builder tab keeps saving.
CREATE TRIGGER route_revision BEFORE UPDATE OF name, ride_type, geometry, waypoints, annotations, alternatives, distance_m, elevation_gain_m ON public.routes FOR EACH ROW EXECUTE FUNCTION public.bump_route_revision();

-- +goose Down
DROP TABLE IF EXISTS public.routes;
DROP TABLE IF EXISTS public.login_codes;
DROP TABLE IF EXISTS public.sessions;
DROP TABLE IF EXISTS public.users;
DROP FUNCTION IF EXISTS public.bump_route_revision();
