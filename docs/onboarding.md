# Development setup

You need Go 1.27.4+, Docker with Compose, and Node.js 24 when editing the map UI (matching CI).

## Run locally

```sh
cp .env.example .env
# Set MAPBOX_PUBLIC_TOKEN in .env to enable maps.
make dev
```

Open [localhost:3001](http://localhost:3001). `make dev` starts PostgreSQL and
Redis, applies migrations and runs Go. The database uses port
55432 and Redis uses 56379. Stop the app with Ctrl+C; `make db-down` stops its
dependencies without deleting their volumes.

The Makefile loads `.env` and `.env.local`; neither belongs in Git. A public
Mapbox token is visible in the browser by design: restrict its allowed origins.
Keep routing, geocoding, email and other private credentials server-side.
BRouter handles cycling directions and surface tags; Mapbox handles maps and search.

Drawing works without signing in. To test saving, the library and publishing,
sign in with any email address. With `RESEND_API_KEY` unset in development,
login codes appear in the app terminal. Do not enable auth bypass in production.

Saving place-search results as route stops requires permanent geocoding. Leave
`MAPBOX_GEOCODING_PERMANENT=false` until account eligibility and storage pricing
are confirmed. See `.env.example`
for the remaining configuration options.

## Making changes

```sh
make generate          # after editing .templ files; commit generated Go too
npm ci --ignore-scripts
npm run check:mapper   # strict TypeScript checks
npm run check:async    # async, library and Strava UI regressions
npm run check:history  # editor history and map interaction regressions
npm run build:mapper   # after map source changes; commit generated assets too
make test              # Go tests with race detection
make test-db           # database checks against separate retki_test database
go vet ./...
```

Use tests appropriate to the change. Rebuild the Go app after asset changes;
assets are embedded in the binary. Do not edit generated files directly.
See [architecture](architecture.md) for module boundaries and saved-map contracts.

Fresh databases start with `00001_initial_schema.sql`. Migration 33 upgrades legacy
ride databases to the route library, preserving route IDs, owners and content.
Add subsequent numbered SQL files under `internal/migrations`. Keep migrations
backward compatible and separate destructive cleanup from behavior changes.
A failed deployment can have applied earlier migrations; app rollback does not
reverse them. See [database performance](database-performance.md).

## Troubleshooting

- `make db-logs`: PostgreSQL logs
- `make migrate-status`: applied migrations
- `docker compose ps`: local dependency status
- Ports 3001, 55432 and 56379 must be available.
- `docker compose down -v` deletes local database volumes; avoid it unless intended.

For product controls, use [the route-builder guide](route-builder.md).
For hosting, use [deployment](deploy.md) and [operations](operations.md).

If the route library reports that routes could not be loaded, run `make migrate`
and restart the app. Migration 33 bridges the old `saved_routes` schema to `routes`
without resetting your database or deleting your saved routes. Strava jobs need
migrations 36–37. Run all pending migrations rather than choosing a version by hand.
