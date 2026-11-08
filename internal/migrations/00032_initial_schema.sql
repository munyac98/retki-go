-- +goose Up
-- Pre-release baseline. Version 32 also advances existing local databases from
-- the former migration chain without resetting their data or migration ledger.
-- +goose StatementBegin
DO $baseline$
BEGIN
IF to_regclass('public.users') IS NULL THEN
CREATE EXTENSION IF NOT EXISTS cube WITH SCHEMA public;

CREATE EXTENSION IF NOT EXISTS earthdistance WITH SCHEMA public;

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

CREATE FUNCTION public.bump_saved_route_revision() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 NEW.revision := OLD.revision + 1;
 RETURN NEW;
END;
$$;

CREATE TABLE public.cycling_places (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category text NOT NULL,
    name text NOT NULL,
    address text DEFAULT ''::text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    website_url text DEFAULT ''::text NOT NULL,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    source text DEFAULT 'manual'::text NOT NULL,
    source_id text DEFAULT ''::text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT cycling_places_address_check CHECK ((char_length(address) <= 300)),
    CONSTRAINT cycling_places_category_check CHECK ((category = ANY (ARRAY['cafe'::text, 'bike_shop'::text, 'repair_station'::text]))),
    CONSTRAINT cycling_places_city_check CHECK ((char_length(city) <= 100)),
    CONSTRAINT cycling_places_latitude_check CHECK (((latitude >= ('-90'::integer)::double precision) AND (latitude <= (90)::double precision))),
    CONSTRAINT cycling_places_longitude_check CHECK (((longitude >= ('-180'::integer)::double precision) AND (longitude <= (180)::double precision))),
    CONSTRAINT cycling_places_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 150))),
    CONSTRAINT cycling_places_source_check CHECK (((char_length(source) >= 1) AND (char_length(source) <= 50))),
    CONSTRAINT cycling_places_source_id_check CHECK ((char_length(source_id) <= 200)),
    CONSTRAINT cycling_places_website_url_check CHECK ((char_length(website_url) <= 500))
);

CREATE TABLE public.login_codes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    code_hash bytea NOT NULL,
    request_ip_hash bytea,
    attempt_count smallint DEFAULT 0 NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT login_codes_attempt_count_check CHECK ((attempt_count >= 0)),
    CONSTRAINT login_codes_code_hash_check CHECK ((octet_length(code_hash) = 32)),
    CONSTRAINT login_codes_request_ip_hash_check CHECK (((request_ip_hash IS NULL) OR (octet_length(request_ip_hash) = 32)))
);

CREATE TABLE public.map_defaults (
    singleton boolean DEFAULT true NOT NULL,
    style text DEFAULT 'outdoors'::text NOT NULL,
    dimension text DEFAULT '2d'::text NOT NULL,
    light_preset text DEFAULT 'day'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT map_defaults_dimension_check CHECK ((dimension = ANY (ARRAY['2d'::text, '3d'::text]))),
    CONSTRAINT map_defaults_light_preset_check CHECK ((light_preset = ANY (ARRAY['day'::text, 'dusk'::text, 'night'::text]))),
    CONSTRAINT map_defaults_singleton_check CHECK (singleton),
    CONSTRAINT map_defaults_style_check CHECK ((style = ANY (ARRAY['streets'::text, 'outdoors'::text, 'light'::text, 'dark'::text, 'satellite'::text])))
);

CREATE TABLE public.ride_dates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ride_id uuid NOT NULL,
    ride_date date NOT NULL,
    name text NOT NULL,
    start_time time without time zone NOT NULL,
    timezone text NOT NULL,
    status text DEFAULT 'scheduled'::text NOT NULL,
    meetup_name text DEFAULT ''::text NOT NULL,
    meetup_address text DEFAULT ''::text NOT NULL,
    notes text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    route_id uuid,
    ride_types text[] DEFAULT ARRAY['road'::text] NOT NULL,
    drop_policy text DEFAULT 'regroup'::text NOT NULL,
    distance_km numeric(7,2),
    elevation_m integer,
    meetup_latitude double precision,
    meetup_longitude double precision,
    schedule_id uuid,
    inherits_schedule boolean DEFAULT false NOT NULL,
    CONSTRAINT ride_dates_distance_km_check CHECK (((distance_km IS NULL) OR ((distance_km > (0)::numeric) AND (distance_km <= (1000)::numeric)))),
    CONSTRAINT ride_dates_drop_policy_check CHECK ((drop_policy = ANY (ARRAY['no_drop'::text, 'regroup'::text, 'drop'::text]))),
    CONSTRAINT ride_dates_elevation_m_check CHECK (((elevation_m IS NULL) OR ((elevation_m >= 0) AND (elevation_m <= 30000)))),
    CONSTRAINT ride_dates_meetup_address_check CHECK ((char_length(meetup_address) <= 300)),
    CONSTRAINT ride_dates_meetup_coordinates_check CHECK (((meetup_latitude IS NULL) = (meetup_longitude IS NULL))),
    CONSTRAINT ride_dates_meetup_latitude_check CHECK (((meetup_latitude IS NULL) OR ((meetup_latitude >= ('-90'::integer)::double precision) AND (meetup_latitude <= (90)::double precision)))),
    CONSTRAINT ride_dates_meetup_longitude_check CHECK (((meetup_longitude IS NULL) OR ((meetup_longitude >= ('-180'::integer)::double precision) AND (meetup_longitude <= (180)::double precision)))),
    CONSTRAINT ride_dates_meetup_name_check CHECK ((char_length(meetup_name) <= 150)),
    CONSTRAINT ride_dates_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 100))),
    CONSTRAINT ride_dates_notes_check CHECK ((char_length(notes) <= 2000)),
    CONSTRAINT ride_dates_ride_types_check CHECK (((cardinality(ride_types) >= 1) AND (cardinality(ride_types) <= 3) AND (ride_types <@ ARRAY['road'::text, 'gravel'::text, 'mountain_bike'::text]))),
    CONSTRAINT ride_dates_status_check CHECK ((status = ANY (ARRAY['scheduled'::text, 'cancelled'::text]))),
    CONSTRAINT ride_dates_timezone_check CHECK (((char_length(timezone) >= 1) AND (char_length(timezone) <= 100)))
);

CREATE TABLE public.ride_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ride_id uuid NOT NULL,
    label text NOT NULL,
    url text NOT NULL,
    link_type text DEFAULT 'update'::text NOT NULL,
    required boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ride_links_label_check CHECK (((char_length(label) >= 1) AND (char_length(label) <= 100))),
    CONSTRAINT ride_links_link_type_check CHECK ((link_type = ANY (ARRAY['update'::text, 'waiver'::text, 'registration'::text, 'membership'::text]))),
    CONSTRAINT ride_links_url_check CHECK (((char_length(url) >= 1) AND (char_length(url) <= 1000)))
);

CREATE TABLE public.ride_schedules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ride_id uuid NOT NULL,
    route_id uuid,
    name text NOT NULL,
    day_of_week smallint NOT NULL,
    weeks_of_month smallint[] DEFAULT '{}'::smallint[] NOT NULL,
    starts_on date,
    ends_on date,
    start_time time without time zone,
    timezone text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    meetup_name text DEFAULT ''::text NOT NULL,
    meetup_address text DEFAULT ''::text NOT NULL,
    meetup_latitude double precision,
    meetup_longitude double precision,
    ride_types text[] DEFAULT ARRAY['road'::text] NOT NULL,
    drop_policy text DEFAULT 'regroup'::text NOT NULL,
    distance_km numeric(7,2),
    elevation_m integer,
    notes text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT ride_schedules_active_start_time_check CHECK (((NOT active) OR (start_time IS NOT NULL))),
    CONSTRAINT ride_schedules_check CHECK (((starts_on IS NULL) OR (ends_on IS NULL) OR (starts_on <= ends_on))),
    CONSTRAINT ride_schedules_check1 CHECK (((meetup_latitude IS NULL) = (meetup_longitude IS NULL))),
    CONSTRAINT ride_schedules_day_of_week_check CHECK (((day_of_week >= 0) AND (day_of_week <= 6))),
    CONSTRAINT ride_schedules_distance_km_check CHECK (((distance_km IS NULL) OR ((distance_km > (0)::numeric) AND (distance_km <= (1000)::numeric)))),
    CONSTRAINT ride_schedules_drop_policy_check CHECK ((drop_policy = ANY (ARRAY['no_drop'::text, 'regroup'::text, 'drop'::text]))),
    CONSTRAINT ride_schedules_elevation_m_check CHECK (((elevation_m IS NULL) OR ((elevation_m >= 0) AND (elevation_m <= 30000)))),
    CONSTRAINT ride_schedules_meetup_address_check CHECK ((char_length(meetup_address) <= 300)),
    CONSTRAINT ride_schedules_meetup_latitude_check CHECK (((meetup_latitude IS NULL) OR ((meetup_latitude >= ('-90'::integer)::double precision) AND (meetup_latitude <= (90)::double precision)))),
    CONSTRAINT ride_schedules_meetup_longitude_check CHECK (((meetup_longitude IS NULL) OR ((meetup_longitude >= ('-180'::integer)::double precision) AND (meetup_longitude <= (180)::double precision)))),
    CONSTRAINT ride_schedules_meetup_name_check CHECK ((char_length(meetup_name) <= 150)),
    CONSTRAINT ride_schedules_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 100))),
    CONSTRAINT ride_schedules_notes_check CHECK ((char_length(notes) <= 2000)),
    CONSTRAINT ride_schedules_ride_types_check CHECK (((cardinality(ride_types) >= 1) AND (cardinality(ride_types) <= 3) AND (ride_types <@ ARRAY['road'::text, 'gravel'::text, 'mountain_bike'::text]))),
    CONSTRAINT ride_schedules_timezone_check CHECK (((char_length(timezone) >= 1) AND (char_length(timezone) <= 100))),
    CONSTRAINT ride_schedules_weeks_of_month_check CHECK (((cardinality(weeks_of_month) <= 5) AND (weeks_of_month <@ ARRAY[(1)::smallint, (2)::smallint, (3)::smallint, (4)::smallint, (5)::smallint])))
);

CREATE TABLE public.rides (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_id uuid NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    visibility text DEFAULT 'private'::text NOT NULL,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    tags text[] DEFAULT '{}'::text[] NOT NULL,
    image_url text,
    units text DEFAULT 'metric'::text NOT NULL,
    CONSTRAINT rides_city_check CHECK ((char_length(city) <= 100)),
    CONSTRAINT rides_description_check CHECK ((char_length(description) <= 2000)),
    CONSTRAINT rides_image_url_check CHECK (((image_url IS NULL) OR (char_length(image_url) <= 1000))),
    CONSTRAINT rides_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 100))),
    CONSTRAINT rides_slug_check CHECK (((char_length(slug) >= 1) AND (char_length(slug) <= 120))),
    CONSTRAINT rides_units_check CHECK ((units = ANY (ARRAY['metric'::text, 'imperial'::text]))),
    CONSTRAINT rides_visibility_check CHECK ((visibility = ANY (ARRAY['public'::text, 'unlisted'::text, 'private'::text])))
);

CREATE TABLE public.saved_routes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ride_id uuid,
    created_by uuid NOT NULL,
    name text NOT NULL,
    ride_type text NOT NULL,
    source_type text NOT NULL,
    geometry jsonb,
    distance_m integer NOT NULL,
    elevation_gain_m integer NOT NULL,
    original_filename text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    annotations jsonb,
    alternatives jsonb,
    external_url text,
    waypoints jsonb,
    revision bigint DEFAULT 1 NOT NULL,
    creation_key uuid,
    creation_digest text,
    variant_count integer GENERATED ALWAYS AS (
CASE
    WHEN (jsonb_typeof((alternatives -> 'variants'::text)) = 'array'::text) THEN jsonb_array_length((alternatives -> 'variants'::text))
    ELSE 0
END) STORED,
    CONSTRAINT saved_routes_distance_m_check CHECK ((distance_m >= 0)),
    CONSTRAINT saved_routes_elevation_gain_m_check CHECK ((elevation_gain_m >= 0)),
    CONSTRAINT saved_routes_external_url_check CHECK (((external_url IS NULL) OR (char_length(external_url) <= 1000))),
    CONSTRAINT saved_routes_geometry_check CHECK (((geometry IS NULL) OR (jsonb_typeof(geometry) = 'array'::text))),
    CONSTRAINT saved_routes_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 100))),
    CONSTRAINT saved_routes_original_filename_check CHECK (((original_filename IS NULL) OR (char_length(original_filename) <= 255))),
    CONSTRAINT saved_routes_ride_type_check CHECK ((ride_type = ANY (ARRAY['road'::text, 'gravel'::text, 'mountain_bike'::text]))),
    CONSTRAINT saved_routes_source_type_check CHECK ((source_type = ANY (ARRAY['none'::text, 'gpx'::text, 'drawn'::text, 'external'::text]))),
    CONSTRAINT saved_routes_waypoints_check CHECK (((waypoints IS NULL) OR (jsonb_typeof(waypoints) = 'array'::text)))
);

CREATE TABLE public.sessions (
    token_hash bytea NOT NULL,
    user_id uuid NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT sessions_token_hash_check CHECK ((octet_length(token_hash) = 32))
);

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    platform_role text DEFAULT 'user'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT users_platform_role_check CHECK ((platform_role = ANY (ARRAY['user'::text, 'admin'::text])))
);

ALTER TABLE ONLY public.cycling_places
    ADD CONSTRAINT cycling_places_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.login_codes
    ADD CONSTRAINT login_codes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.map_defaults
    ADD CONSTRAINT map_defaults_pkey PRIMARY KEY (singleton);

ALTER TABLE ONLY public.ride_dates
    ADD CONSTRAINT ride_dates_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.ride_links
    ADD CONSTRAINT ride_links_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.ride_schedules
    ADD CONSTRAINT ride_schedules_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.rides
    ADD CONSTRAINT rides_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.saved_routes
    ADD CONSTRAINT saved_routes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (token_hash);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);

CREATE INDEX cycling_places_public_category_idx ON public.cycling_places USING btree (category, lower(name), id) WHERE (active AND (deleted_at IS NULL));

CREATE INDEX cycling_places_public_city_idx ON public.cycling_places USING btree (lower(city), id) WHERE (active AND (deleted_at IS NULL));

CREATE INDEX cycling_places_public_location_idx ON public.cycling_places USING gist (public.ll_to_earth(latitude, longitude)) WHERE (active AND (deleted_at IS NULL));

CREATE INDEX cycling_places_public_map_bounds_idx ON public.cycling_places USING btree (latitude, longitude) WHERE (active AND (deleted_at IS NULL));

CREATE INDEX cycling_places_public_name_idx ON public.cycling_places USING btree (lower(name), id) WHERE (active AND (deleted_at IS NULL));

CREATE INDEX cycling_places_public_search_idx ON public.cycling_places USING gin ((((((name || ' '::text) || city) || ' '::text) || address)) public.gin_trgm_ops) WHERE (active AND (deleted_at IS NULL));

CREATE UNIQUE INDEX cycling_places_source_unique ON public.cycling_places USING btree (source, source_id) WHERE ((source_id <> ''::text) AND (deleted_at IS NULL));

CREATE INDEX login_codes_active_email_created_idx ON public.login_codes USING btree (lower(email), created_at DESC) WHERE (consumed_at IS NULL);

CREATE INDEX login_codes_consumed_idx ON public.login_codes USING btree (consumed_at) WHERE (consumed_at IS NOT NULL);

CREATE INDEX login_codes_email_created_idx ON public.login_codes USING btree (lower(email), created_at DESC);

CREATE INDEX login_codes_expiry_idx ON public.login_codes USING btree (expires_at);

CREATE INDEX ride_dates_public_calendar_idx ON public.ride_dates USING btree (ride_date, start_time, ride_id) WHERE ((status = 'scheduled'::text) AND (deleted_at IS NULL));

CREATE INDEX ride_dates_public_map_bounds_idx ON public.ride_dates USING btree (meetup_latitude, meetup_longitude, ride_date) WHERE ((deleted_at IS NULL) AND (status = 'scheduled'::text) AND (meetup_latitude IS NOT NULL) AND (meetup_longitude IS NOT NULL));

CREATE INDEX ride_dates_removed_occurrence_idx ON public.ride_dates USING btree (schedule_id, ride_date) WHERE ((schedule_id IS NOT NULL) AND (deleted_at IS NOT NULL) AND (NOT inherits_schedule));

CREATE INDEX ride_dates_ride_date_idx ON public.ride_dates USING btree (ride_id, ride_date, start_time) WHERE (deleted_at IS NULL);

CREATE INDEX ride_dates_ride_types_idx ON public.ride_dates USING gin (ride_types) WHERE ((status = 'scheduled'::text) AND (deleted_at IS NULL));

CREATE INDEX ride_dates_route_idx ON public.ride_dates USING btree (route_id) WHERE (route_id IS NOT NULL);

CREATE UNIQUE INDEX ride_dates_schedule_date_idx ON public.ride_dates USING btree (schedule_id, ride_date) WHERE ((schedule_id IS NOT NULL) AND (deleted_at IS NULL));

CREATE INDEX ride_dates_scheduled_location_idx ON public.ride_dates USING gist (public.ll_to_earth(meetup_latitude, meetup_longitude)) WHERE ((status = 'scheduled'::text) AND (deleted_at IS NULL) AND (meetup_latitude IS NOT NULL) AND (meetup_longitude IS NOT NULL));

CREATE INDEX ride_links_ride_order_idx ON public.ride_links USING btree (ride_id, sort_order, id);

CREATE INDEX ride_schedules_ride_idx ON public.ride_schedules USING btree (ride_id, day_of_week, start_time) WHERE (deleted_at IS NULL);

CREATE INDEX rides_owner_updated_idx ON public.rides USING btree (owner_id, updated_at DESC) WHERE (deleted_at IS NULL);

CREATE INDEX rides_public_idx ON public.rides USING btree (updated_at DESC) WHERE ((visibility = 'public'::text) AND (published_at IS NOT NULL) AND (deleted_at IS NULL));

CREATE INDEX rides_public_name_idx ON public.rides USING btree (lower(name), id) WHERE ((visibility = 'public'::text) AND (published_at IS NOT NULL) AND (deleted_at IS NULL));

CREATE INDEX rides_public_search_idx ON public.rides USING gin ((((((name || ' '::text) || city) || ' '::text) || description)) public.gin_trgm_ops) WHERE ((visibility = 'public'::text) AND (published_at IS NOT NULL) AND (deleted_at IS NULL));

CREATE UNIQUE INDEX rides_slug_unique ON public.rides USING btree (lower(slug)) WHERE (deleted_at IS NULL);

CREATE INDEX rides_tags_idx ON public.rides USING gin (tags) WHERE (deleted_at IS NULL);

CREATE UNIQUE INDEX saved_route_creation_key ON public.saved_routes USING btree (created_by, creation_key);

CREATE INDEX saved_routes_ride_name_idx ON public.saved_routes USING btree (ride_id, lower(name), id) WHERE (deleted_at IS NULL);

CREATE INDEX saved_routes_ride_recent_idx ON public.saved_routes USING btree (ride_id, created_at DESC, id DESC) WHERE (deleted_at IS NULL);

CREATE INDEX sessions_expiry_idx ON public.sessions USING btree (expires_at) WHERE (revoked_at IS NULL);

CREATE INDEX sessions_revoked_idx ON public.sessions USING btree (revoked_at) WHERE (revoked_at IS NOT NULL);

CREATE INDEX sessions_user_expiry_idx ON public.sessions USING btree (user_id, expires_at DESC);

CREATE UNIQUE INDEX users_email_unique ON public.users USING btree (lower(email));

CREATE TRIGGER saved_route_revision BEFORE UPDATE ON public.saved_routes FOR EACH ROW EXECUTE FUNCTION public.bump_saved_route_revision();

ALTER TABLE ONLY public.ride_dates
    ADD CONSTRAINT ride_dates_ride_id_fkey FOREIGN KEY (ride_id) REFERENCES public.rides(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.ride_dates
    ADD CONSTRAINT ride_dates_route_id_fkey FOREIGN KEY (route_id) REFERENCES public.saved_routes(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.ride_dates
    ADD CONSTRAINT ride_dates_schedule_id_fkey FOREIGN KEY (schedule_id) REFERENCES public.ride_schedules(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.ride_links
    ADD CONSTRAINT ride_links_ride_id_fkey FOREIGN KEY (ride_id) REFERENCES public.rides(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.ride_schedules
    ADD CONSTRAINT ride_schedules_ride_id_fkey FOREIGN KEY (ride_id) REFERENCES public.rides(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.ride_schedules
    ADD CONSTRAINT ride_schedules_route_id_fkey FOREIGN KEY (route_id) REFERENCES public.saved_routes(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.rides
    ADD CONSTRAINT rides_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id);

ALTER TABLE ONLY public.saved_routes
    ADD CONSTRAINT saved_routes_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);

ALTER TABLE ONLY public.saved_routes
    ADD CONSTRAINT saved_routes_ride_id_fkey FOREIGN KEY (ride_id) REFERENCES public.rides(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
END IF;
END
$baseline$;
-- +goose StatementEnd

INSERT INTO map_defaults (singleton) VALUES (true) ON CONFLICT (singleton) DO NOTHING;

-- Remove storage that no application path reads or writes.
DROP TABLE IF EXISTS feedback_messages, legacy_import_runs;
ALTER TABLE saved_routes
    DROP COLUMN IF EXISTS encoded_polyline,
    DROP COLUMN IF EXISTS encoded_waypoints,
    DROP COLUMN IF EXISTS encoded_elevation_profile,
    DROP COLUMN IF EXISTS elevation_loss_m;
DROP INDEX IF EXISTS saved_routes_planning_start_idx;
