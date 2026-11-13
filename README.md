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
Development sign-in codes appear in the terminal when email delivery is unset.

## Development

```sh
make test          # Go tests with race detection
make test-db       # Tests against the separate retki_test database
make generate      # After changing .templ files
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

## Reference

- [Development setup](docs/onboarding.md)
- [Route builder and feature flags](docs/route-builder.md)
- [Architecture](docs/architecture.md)
- [Strava setup, jobs and troubleshooting](docs/strava.md)
- [Database queries and limits](docs/database-performance.md)
- [Deployment](docs/deploy.md) and [operations](docs/operations.md)
