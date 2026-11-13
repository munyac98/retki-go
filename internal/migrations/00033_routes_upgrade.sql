-- +goose Up
-- Bridge databases created before the routes-only baseline. Keep legacy data intact.
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION public.bump_route_revision() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 NEW.revision := OLD.revision + 1;
 RETURN NEW;
END;
$$;
-- +goose StatementEnd

-- +goose StatementBegin
DO $$
BEGIN
IF to_regclass('public.routes') IS NULL THEN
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


IF to_regclass('public.saved_routes') IS NOT NULL THEN
 INSERT INTO public.routes (id, owner_id, name, ride_type, geometry, waypoints, annotations, alternatives, distance_m, elevation_gain_m, revision, creation_key, creation_digest, created_at, updated_at, deleted_at)
 SELECT id, created_by, name, ride_type, geometry, waypoints, annotations, alternatives, distance_m, elevation_gain_m, revision, creation_key, creation_digest, created_at, updated_at, deleted_at FROM public.saved_routes;
END IF;
END IF;
END;
$$;
-- +goose StatementEnd

-- +goose Down
-- Deliberately retain routes: rolling back must not delete saved work.
SELECT 1;
