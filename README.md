# Retki Go

The standalone Go rewrite of the cycling discovery application.

## Run locally

Requirements:

- Go 1.26 or newer
- Docker with Compose

Start PostgreSQL and Redis, apply migrations, load representative development
data, and run the web service:

```sh
make dev
```

Open <http://localhost:3001>. Stop the web service with `Ctrl+C`. The local
database continues running between sessions; stop it with `make db-down`.

PostgreSQL uses port `55432` and Redis uses `56379` so they can run beside the
existing application. Database data is stored in a named Docker volume. Local
Redis holds disposable rate-limit counters only.

The development seed is idempotent and provides four useful accounts:

- `admin@example.test`, a platform administrator
- `owner@example.test`, a ride owner with public and private rides
- `manager@example.test`, a regular account with no shared ride access
- `empty@example.test`, an empty first-time-user workspace

Request a sign-in code normally. In development, the code is printed in the
terminal running the app. The seed command refuses to run when
`APP_ENV=production`.

## Common commands

```sh
make test              # unit tests with the race detector
make test-db           # database access-rule tests against a separate retki_test database
make generate          # regenerate templ components
make migrate-status    # show applied database migrations
make db-logs           # follow PostgreSQL logs
```

For a detailed explanation of the product, workflows, available features and
remaining limitations, read the [product report](docs/product-report.md).
New contributors should follow [`docs/onboarding.md`](docs/onboarding.md).
Local evidence and remaining hosted-release gates are tracked in [`docs/launch-readiness.md`](docs/launch-readiness.md).
Database limits, search behavior, geospatial indexing, and retry rules are in
[`docs/database-performance.md`](docs/database-performance.md).
Production alerting, recovery, and scaling guidance is in
[`docs/operations.md`](docs/operations.md).
Routing-provider decisions, quality benchmarks, global scaling, and bulk import
design are in [`docs/routing-architecture.md`](docs/routing-architecture.md).

Pull requests and changes merged to `main` run secret and vulnerability scans,
formatting, vet, race-enabled tests, a complete PostgreSQL migration check, and
a production container build.

## Configuration

Development works without copying an environment file. `make dev` supplies the
local `DATABASE_URL` and `REDIS_URL`; the application has safe defaults for
everything else.
Set `MAPBOX_PUBLIC_TOKEN` to display the route builder. Mapbox public tokens are
sent to the browser and should be restricted to the application's domains in
Mapbox. The server uses `MAPBOX_GEOCODING_TOKEN` (or the server-only routing
token when it is unset) to geocode meeting-point addresses when a browser does
not submit coordinates; successful lookups are cached in-process for 24 hours.
Route snapping is performed server-side through a configurable routing
provider. Production uses Mapbox Directions with `MAPBOX_ROUTING_TOKEN` and
falls back to `BROUTER_URL`; local development uses BRouter by default.

For local Mapbox testing, copy `.env.example` to `.env` and put the public token
in `MAPBOX_PUBLIC_TOKEN`. `make` loads `.env` and `.env.local` automatically.
Files whose names begin with `.` are hidden by default; use `ls -la` in a
terminal or press Command-Shift-Period in Finder to show them. Never put a real
token in `.env.example`.

For direct execution or deployment, use `.env.example` as a reference and
provide `DATABASE_URL` and `REDIS_URL`. Redis centrally limits login email,
verification and routing requests so protection remains consistent
across multiple application instances. On Render, set
`TRUST_PROXY_HEADERS=true` so per-IP limits use Cloudflare's validated
`CF-Connecting-IP` header. Leave it false on deployments where that header is
not overwritten by a trusted edge; caller-controlled `X-Forwarded-For` values
are intentionally ignored.
Session cookies are always secure when `APP_ENV=production`.
LaunchDarkly and OpenTelemetry are optional locally and
use safe no-op behavior when their variables are absent. Production telemetry
is sent to Grafana Cloud through standard OTLP environment variables, keeping
the application independent from that vendor.

To use Grafana Cloud's free tier, copy the OTLP endpoint and Basic
Authentication header from the stack's OpenTelemetry connection details into
`OTEL_EXPORTER_OTLP_ENDPOINT` and `OTEL_EXPORTER_OTLP_HEADERS`. The service then
exports sampled traces, standard HTTP metrics, and rate-limit denial counts.
JSON logs remain on stdout for the deployment platform; application errors
include request and trace IDs, and only failed or slower-than-two-second HTTP
requests receive an additional outcome log. This avoids logging every healthy
request.

The service exposes `/api/health` for process health and `/api/ready` for
dependency readiness.

The `route-builder` LaunchDarkly flag is enabled by default and can be targeted
to individual signed-in users. The experimental `route-3d-preview` flag defaults off for both builder and public maps. Set `ROUTE_3D_PREVIEW_ENABLED=true` for local opt-in without LaunchDarkly; with LaunchDarkly, it is the fallback value. No SDK key reaches the browser.

## Container deployment

Build one production image containing the web and migration binaries:

```sh
docker build -t retki-go .
```

Run `/app/retki-migrate up` as a release or pre-deploy command with
`DATABASE_URL` configured, then start the normal image command. Migrations are
not coupled to every application startup, so scaling the web process does not
make several instances race to migrate the same database. The runtime runs as
a non-root user and includes CA certificates and timezone data.

## Render deployment

Follow the step-by-step [`docs/deploy-render.md`](docs/deploy-render.md) runbook
for account preparation, Blueprint creation, DNS, smoke tests, rollback, and
routine operations.

The root `render.yaml` provisions Render's smallest always-on web service, its
smallest non-expiring Postgres database with 1 GB of storage, and a free Key
Value instance in Ohio. This keeps the production baseline near $13/month while
avoiding web cold starts and 30-day database expiry. Rate-limit counters are
disposable, so Key Value persistence is intentionally disabled. Keeping all
three resources in one region keeps database and rate-limit traffic on Render's
private network.

Create a Blueprint from this repository and provide the prompted
`RESEND_API_KEY`, `MAPBOX_PUBLIC_TOKEN`, and `MAPBOX_ROUTING_TOKEN` values. Render waits for GitHub CI,
runs migrations as a pre-deploy command, checks `/api/ready`, and only then
replaces the running version. Failed builds, migrations, or readiness checks
leave the previous successful deploy serving traffic.

The web process has a 10-connection PostgreSQL pool and a five-second database
statement timeout. Review pool saturation and slow-query telemetry before
raising the connection count; each additional web instance creates its own
pool. Set optional LaunchDarkly and OTLP variables in the Render dashboard when
those integrations are needed.

Hosting: [costs and tradeoffs](docs/hosting.md), [Render deployment](docs/deploy-render.md).
