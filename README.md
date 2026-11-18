# Retki

A cycling route builder with route variants, GPX import/export, a saved route
library and public sharing. Optional Strava imports run as background jobs.

## Run locally

Requires Go 1.27.4+ and Docker Compose.

```sh
cp .env.example .env
# Set MAPBOX_PUBLIC_TOKEN in .env.
make dev
```

Open [localhost:3001](http://localhost:3001). This starts PostgreSQL and Redis,
applies migrations and runs the app. Drawing works without an account.

The Makefile loads `.env` and `.env.local`. Keep them out of Git. Saving and
sharing work without an account: a secure browser cookie controls guest routes.
Sign in to move those routes into an account and access them across devices.
When email delivery is unset in development, codes appear in the terminal.
Mapbox address-search results can only be saved when `MAPBOX_GEOCODING_PERMANENT` is enabled
for an eligible Mapbox account. Café/food search uses OpenStreetMap by default;
`MAPBOX_SEARCH_STORAGE_ALLOWED` requires separate permission to store Search Box
results. See `.env.example` for configuration.

## Development

```sh
make test           # Go tests with race detection
make test-db        # PostgreSQL and Redis integration tests
make test-container # Production-image smoke test (also requires curl)
make generate       # After changing .templ files
make migrate-status # Check local schema migrations
```

For map UI changes, use Node.js 24 (as CI does):

```sh
npm ci --ignore-scripts
npm run check:mapper
npm run check:async
npm run check:history
npm run build:mapper
```

Commit generated templates and map assets with their source changes. Restart Go
after changing embedded assets. `make db-down` stops the local dependencies.

The container smoke test creates and removes a separate PostgreSQL/Redis stack.
It uses dummy configuration and does not use application credentials or call
email, map or routing providers.

Local dependencies use ports 55432 (PostgreSQL) and 56379 (Redis).
Use `make db-logs` for database logs. If the schema is behind, run `make migrate`
and restart Go. `docker compose down -v` deletes local data.

## Reference

- [Deploy with Supabase and DigitalOcean](docs/deploy.md)
- [Route builder and feature flags](docs/route-builder.md)
- [Architecture](docs/architecture.md)
- [Strava setup, jobs and troubleshooting](docs/strava.md)
- [Database queries and limits](docs/database-performance.md)
- [Monitoring, releases and recovery](docs/operations.md)
- [Scaling, spam controls and cookies explained](docs/scaling-and-cookies.md)
