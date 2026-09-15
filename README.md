# Retki Go

The standalone Go rewrite of the cycling discovery application.

## Run locally

Requirements:

- Go 1.26 or newer
- Docker with Compose

Start PostgreSQL, apply migrations, and run the web service:

```sh
make dev
```

Open <http://localhost:3001>. Stop the web service with `Ctrl+C`. The local
database continues running between sessions; stop it with `make db-down`.

The database uses port `55432` so it can run beside the existing application's
database. Its data is stored in a named Docker volume.

## Common commands

```sh
make test              # unit tests with the race detector
make generate          # regenerate templ components
make migrate-status    # show applied database migrations
make db-logs           # follow PostgreSQL logs
```

## Configuration

Development works without copying an environment file. `make dev` supplies the
local `DATABASE_URL`; the application has safe defaults for everything else.
Set `MAPBOX_PUBLIC_TOKEN` to display the route builder. Mapbox public tokens are
sent to the browser and should be restricted to the application's domains in
Mapbox. Route snapping is performed server-side through the configurable
`BROUTER_URL`.

For direct execution or deployment, use `.env.example` as a reference and
provide `DATABASE_URL`. LaunchDarkly and OpenTelemetry are optional locally and
use safe no-op behavior when their variables are absent. Production telemetry
is sent to Grafana Cloud through standard OTLP environment variables, keeping
the application independent from that vendor.

The service exposes `/api/health` for process health and `/api/ready` for
dependency readiness.
