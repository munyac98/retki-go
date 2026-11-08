# Development setup

You need Go 1.26.10+, Docker with Compose, and Node.js 24+ when editing the map UI.

## Run locally

```sh
cp .env.example .env
# Set MAPBOX_PUBLIC_TOKEN in .env to enable maps.
make dev
```

Open [localhost:3001](http://localhost:3001). `make dev` starts PostgreSQL and
Redis, applies migrations, seeds demo data and runs Go. The database uses port
55432 and Redis uses 56379. Stop the app with Ctrl+C; `make db-down` stops its
dependencies without deleting their volumes.

The Makefile loads `.env` and `.env.local`; neither belongs in Git. A public
Mapbox token is visible in the browser by design: restrict its allowed origins.
Keep routing, geocoding, email and other private credentials server-side.
BRouter handles cycling directions and surface tags; Mapbox handles maps and search.

Demo sign-in accounts:

- `admin@example.test`: platform administrator
- `owner@example.test`: ride owner
- `manager@example.test`: ordinary account, without shared ride access
- `empty@example.test`: empty workspace

Development login codes appear in the app terminal. Do not run the development
seed or enable auth bypass in production.

Saved search results require `MAPBOX_GEOCODING_TOKEN` and permanent geocoding. Leave
`MAPBOX_GEOCODING_PERMANENT=false` until account eligibility and storage pricing
are confirmed. Manual location/address entry works without it. See `.env.example`
for the remaining configuration options.

## Making changes

```sh
make generate          # after editing .templ files; commit generated Go too
npm ci --ignore-scripts
npm run check:mapper   # strict TypeScript checks
npm run build:mapper   # after map source changes; commit generated assets too
make test              # Go tests with race detection
make test-db           # database checks against separate retki_test database
go vet ./...
```

Use tests appropriate to the change. Rebuild the Go app after asset changes;
assets are embedded in the binary. Do not edit generated files directly.
See [architecture](architecture.md) for module boundaries and saved-map contracts.

The pre-release schema is consolidated in `00032_initial_schema.sql`; version 32
also upgrades existing local databases without clearing them. Add subsequent
numbered SQL files under `internal/migrations`. Keep migrations backward
compatible while the previous app runs, and separate destructive cleanup from
behavior changes. Use concurrent index creation where needed on populated tables.
A failed deployment can have applied earlier migrations; app rollback does not
reverse them. See [database performance](database-performance.md).

## Troubleshooting

- `make db-logs`: PostgreSQL logs
- `make migrate-status`: applied migrations
- `docker compose ps`: local dependency status
- Ports 3001, 55432 and 56379 must be available.
- `docker compose down -v` deletes local database volumes; avoid it unless intended.

For product controls, use [the route-builder guide](route-builder.md).
For hosting, use [deployment](deploy-ovh.md) and [operations](operations.md).
