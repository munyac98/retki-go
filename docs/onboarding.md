# Developer onboarding

## What you need

- Go 1.26.6 or newer
- Docker with Compose
- Git
- Node 22+ (24 recommended) and npm when editing mapper source
- A Mapbox public token only when working on maps or the route builder
- A separate Mapbox routing token only when testing Mapbox Directions

The application is a single Go web process backed by PostgreSQL and Redis. HTML
is generated from `templ` components, static assets are embedded in the binary,
and database migrations are embedded in the migration binary.

## First local run

Clone the repository, enter it, and run:

```sh
make dev
```

This starts PostgreSQL and Redis, applies every migration, loads idempotent
sample data, and starts the application on <http://localhost:3001>.

No local `.env` file is required. The Makefile provides local database and
Redis URLs. To enable maps, copy `.env.example` to `.env` and set:

```sh
MAPBOX_PUBLIC_TOKEN=pk_your_development_token
MAPBOX_ROUTING_TOKEN=your_server_side_routing_token
MAPBOX_GEOCODING_TOKEN=your_optional_server_side_geocoding_token
ROUTING_PROVIDER=mapbox
```

`make` loads `.env` and `.env.local` automatically. The public token is visible
to browser users by design, so restrict it in Mapbox to
`http://localhost:3001` and the production origins. Keep the routing token and
other private credentials server-side. Never commit either local environment
file or put a real token in `.env.example`.

Saved-place search is off by default. Mapbox temporary results cannot be cached or
saved; enable `MAPBOX_GEOCODING_PERMANENT=true` only after confirming account
eligibility and permanent-geocoding pricing. Both builder place suggestions and
meetup suggestions then request `permanent=true`. Manual map placement and address
entry work without this setting. See [Mapbox storage rules](https://docs.mapbox.com/api/search/geocoding/#storing-geocoding-results).

When enabled, the server uses `MAPBOX_GEOCODING_TOKEN`, falling back to the server-only
`MAPBOX_ROUTING_TOKEN`, for best-effort meeting-point geocoding when JavaScript
or an API client submits an address without coordinates. Never expose this token
to browser code. Override `MAPBOX_GEOCODING_URL` or `GEOCODING_TIMEOUT` only for
testing or a provider-compatible proxy.

Request a login code from the application. Development codes are written to the
application terminal. Seeded accounts and their roles are listed in the root
README.

The [cleanup audit](dead-code-audit.md) records removed compatibility APIs and
how unused-code findings were checked. A date has one saved route; alternatives
are named variants inside that route.

The [mapper maintenance guide](mapper-maintenance.md) maps frontend responsibilities, the canonical saved-document contract and focused verification.

## Daily workflow

```sh
make db                 # start PostgreSQL and Redis
make migrate            # apply pending migrations
make seed               # refresh representative local records
make generate           # regenerate Go from .templ files
make test               # race-enabled unit tests
go vet ./...            # static checks
```

Edit `.templ` source files rather than generated `_templ.go` files, then run
`make generate`. Commit both the source and generated output.

Before opening a pull request, run:

```sh
make generate
test -z "$(gofmt -l .)"
go vet ./...
go test -race ./...
go run golang.org/x/vuln/cmd/govulncheck@v1.8.0 ./...
docker build -t retki-go:local .
```

CI repeats these checks, scans Git history for secrets, applies all migrations
to PostgreSQL 17, and builds the production container.

## Database changes

Add a numbered SQL file under `internal/migrations`. Migrations are forward-only
in production: deploy code that remains compatible while a migration runs, and
follow with cleanup in a later release. Use concurrent index creation for
existing tables so deployment does not block writes. A failed pre-deploy
migration prevents the new Render release from receiving traffic.

The query limits, indexes, pagination rules, and retry policy are documented in
[`database-performance.md`](database-performance.md).

## Troubleshooting

- Check dependency status with `docker compose ps`.
- Follow PostgreSQL logs with `make db-logs`.
- Check migration state with `make migrate-status`.
- Ports `55432`, `56379`, and `3001` must be available.
- `make db-down` stops local dependencies without deleting their data.
- `docker compose down -v` also deletes the local database volume. Use it only
  when you intentionally want a clean database.

For map editing controls and the browser verification checklist, see
[Route builder](route-builder.md).

Configuration variables are listed in `.env.example`. Production-only
requirements are described in [`deploy-render.md`](deploy-render.md).
Operational ownership and first-response steps are in
[`operations.md`](operations.md).

The route builder reuses The Mapper source. See [mapper integration](../web/mapper/README.md) for the Node build and [parity inventory](mapper-parity.md) for supported controls and remaining gaps. Generated assets ship inside the Go binary; changing mapper source requires `npm ci --ignore-scripts` and `npm run build:mapper` before `make run`.
