package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

const seedSQL = `
INSERT INTO users (id, email, platform_role)
VALUES
  ('00000000-0000-4000-8000-000000000001', 'admin@example.test', 'admin'),
  ('00000000-0000-4000-8000-000000000002', 'owner@example.test', 'user'),
  ('00000000-0000-4000-8000-000000000003', 'manager@example.test', 'user'),
  ('00000000-0000-4000-8000-000000000004', 'empty@example.test', 'user')
ON CONFLICT ((lower(email))) DO UPDATE
SET platform_role = EXCLUDED.platform_role, deleted_at = NULL, updated_at = now();

INSERT INTO rides (id, owner_id, name, slug, city, description, visibility, published_at)
VALUES
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002',
   'Breakfast Cycling Club', 'breakfast-cycling-club', 'Hamilton',
   'Early Wednesday rides with coffee at the finish. New riders are welcome.', 'public', now()),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002',
   'Escarpment Gravel', 'escarpment-gravel', 'Dundas',
   'Mixed-surface loops through the valley and escarpment.', 'public', now()),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002',
   'Sunday route testing', 'sunday-route-testing', 'Hamilton',
   'A private workspace for testing unfinished dates and routes.', 'private', NULL)
ON CONFLICT ((lower(slug))) WHERE deleted_at IS NULL DO UPDATE
SET name = EXCLUDED.name, city = EXCLUDED.city, description = EXCLUDED.description,
    visibility = EXCLUDED.visibility, published_at = EXCLUDED.published_at,
    deleted_at = NULL, updated_at = now();

INSERT INTO ride_managers (ride_id, user_id)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000003')
ON CONFLICT DO NOTHING;

INSERT INTO saved_routes
  (id, ride_id, created_by, name, ride_type, source_type, geometry, distance_m, elevation_gain_m)
VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
   '00000000-0000-4000-8000-000000000002', 'Waterfront coffee loop', 'road', 'drawn',
	   '[[-79.8847,43.2519],[-79.8718,43.2609],[-79.8551,43.2728],[-79.8262,43.2798],[-79.8458,43.2668],[-79.8847,43.2519]]'::jsonb,
   26500, 180),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002',
   '00000000-0000-4000-8000-000000000002', 'Valley gravel loop', 'gravel', 'drawn',
	   '[[-79.9563,43.2665],[-79.9791,43.2835],[-79.9460,43.3005],[-79.9174,43.2861],[-79.9563,43.2665]]'::jsonb,
   38200, 620)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name, ride_type = EXCLUDED.ride_type, geometry = EXCLUDED.geometry,
    distance_m = EXCLUDED.distance_m, elevation_gain_m = EXCLUDED.elevation_gain_m,
    deleted_at = NULL, updated_at = now();

INSERT INTO ride_dates
  (id, ride_id, route_id, ride_date, name, start_time, timezone, status, meetup_name, meetup_address, notes)
VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001', CURRENT_DATE + ((3 - EXTRACT(ISODOW FROM CURRENT_DATE)::int + 7) % 7),
   'Wednesday morning', '06:15', 'America/Toronto', 'scheduled', 'Durand Coffee', '142 Charlton Ave W, Hamilton, ON',
   'Social pace out of town, regroup before the return.'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002',
   '20000000-0000-4000-8000-000000000002', CURRENT_DATE + ((6 - EXTRACT(ISODOW FROM CURRENT_DATE)::int + 7) % 7),
   'Saturday gravel', '08:30', 'America/Toronto', 'scheduled', 'Dundas Driving Park', '71 Cross St, Dundas, ON',
   'Bring enough water and a spare tube.'),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001',
   NULL, CURRENT_DATE + ((3 - EXTRACT(ISODOW FROM CURRENT_DATE)::int + 14) % 14),
   'Wednesday morning', '06:15', 'America/Toronto', 'scheduled', 'Durand Coffee', '142 Charlton Ave W, Hamilton, ON', '')
ON CONFLICT (id) DO UPDATE
SET ride_date = EXCLUDED.ride_date, route_id = EXCLUDED.route_id, name = EXCLUDED.name,
    start_time = EXCLUDED.start_time, status = EXCLUDED.status, meetup_name = EXCLUDED.meetup_name,
    meetup_address = EXCLUDED.meetup_address, notes = EXCLUDED.notes, deleted_at = NULL, updated_at = now();

INSERT INTO cycling_places
  (id, category, name, address, city, website_url, latitude, longitude, source, source_id)
VALUES
  ('40000000-0000-4000-8000-000000000001', 'cafe', 'Durand Coffee', '142 Charlton Ave W', 'Hamilton', '', 43.2519, -79.8847, 'devseed', 'durand-coffee'),
  ('40000000-0000-4000-8000-000000000002', 'bike_shop', 'Main Cycle Works', '1268 Main St W', 'Hamilton', '', 43.2581, -79.9196, 'devseed', 'main-cycle-works'),
  ('40000000-0000-4000-8000-000000000003', 'repair_station', 'Waterfront repair stand', 'Bayfront Park', 'Hamilton', '', 43.2765, -79.8703, 'devseed', 'bayfront-repair'),
  ('40000000-0000-4000-8000-000000000004', 'cafe', 'Relay Coffee', '27 King William St', 'Hamilton', '', 43.2574, -79.8664, 'devseed', 'relay-coffee')
ON CONFLICT (source, source_id) WHERE source_id <> '' AND deleted_at IS NULL DO UPDATE
SET category = EXCLUDED.category, name = EXCLUDED.name, address = EXCLUDED.address,
    city = EXCLUDED.city, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude,
    active = true, updated_at = now();
`

func main() {
	if os.Getenv("APP_ENV") == "production" {
		log.Fatal("dev seed is disabled in production")
	}
	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		log.Fatal("DATABASE_URL is required")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	pool, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		log.Fatalf("open database: %v", err)
	}
	defer pool.Close()
	if _, err := pool.Exec(ctx, seedSQL); err != nil {
		log.Fatalf("seed development data: %v", err)
	}

	fmt.Println("Development data ready")
	fmt.Println("  admin@example.test   platform administrator")
	fmt.Println("  owner@example.test   owns three rides")
	fmt.Println("  manager@example.test manages Breakfast Cycling Club")
	fmt.Println("  empty@example.test   has an empty workspace")
	fmt.Println("Request a sign-in code and read it from the application log.")
}
