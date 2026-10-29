# Deploying Retki on Render

The repository includes a `render.yaml` Blueprint for the least expensive
production setup that stays warm and retains data:

- one `0.5c-512mb` web service;
- one `0.1c-256mb` PostgreSQL 17 database with 1 GB storage;
- one free, non-persistent Key Value instance for disposable rate limits.

The planning baseline is approximately US$13.30 per month ($7 web, $6 database compute, $0.30 for 1 GB storage), before tax and usage overages. Recheck the resource estimate in the Render dashboard before applying; this is not a guaranteed bill. Pricing reviewed 2026-10-29; see the [hosting comparison](hosting.md).
The web and database are paid because Render's free web service sleeps after 15
idle minutes and free PostgreSQL expires after 30 days. The Key Value service
can be free because losing rate-limit counters during a restart does not lose
application data.

The Blueprint is the infrastructure definition for this deployment. Terraform
would add state storage, credentials, and another update path without improving
this three-resource setup. Introduce Terraform only if the infrastructure grows
across providers or needs reusable environments that the Blueprint cannot
express.

## 1. Prepare accounts and secrets

You need:

1. A Render Hobby workspace connected to the GitHub repository.
2. A Resend API key and a verified sending domain.
3. A Mapbox public token restricted to the production domain and localhost
   development origins. This token is intentionally delivered to browsers; it
   must not have secret scopes.
4. A BRouter-compatible endpoint permitted for the expected production traffic.
   Set `BROUTER_URL` to it. Routing and automatic gravel/surface matching use this
   same endpoint. The public development endpoint is `https://brouter.de/brouter`;
   confirm its usage policy/capacity before relying on it for a public launch.
   Self-hosting a routing engine is not included in the hosting estimate.

The Blueprint prompts for `RESEND_API_KEY`, `MAPBOX_PUBLIC_TOKEN`, and
`BROUTER_URL`. Only the public map token reaches browsers. Never put private
credentials in Git. Mapbox Directions is optional: to use it later, set
`ROUTING_PROVIDER=mapbox` and add a separate server-only `MAPBOX_ROUTING_TOKEN`.
BRouter still handles trails and surface analysis. If the verified Resend sender differs from
`sign-in@send.retki.ca`, update `EMAIL_FROM` in `render.yaml` before deploying.

## 2. Protect the main branch

In GitHub branch protection, require the CI checks named `secrets`, `verify`,
`mapper`, `migrations`, and `container`. Require pull requests for `main` if the
repository has more than one contributor. Render is configured with
`autoDeployTrigger: checksPass`, so a commit deploys only after its checks pass.

## 3. Create the Blueprint

1. In Render, choose **New → Blueprint**.
2. Connect this repository and select `render.yaml`.
3. Confirm that Render proposes exactly three resources: `retki`,
   `retki-postgres`, and `retki-rate-limits`, all in Ohio.
4. Enter the two tokens and routing endpoint.
5. Apply the Blueprint.

The web service receives internal datastore URLs automatically. Both datastores
have empty public IP allowlists. The container listens on port 10000, runs as a
non-root user, and reports readiness at `/api/ready`.

Render builds the image, runs `/app/retki-migrate up` on a separate pre-deploy
instance, starts the candidate release, and waits for readiness. If building,
migration, startup, or readiness fails, the previous healthy release keeps
serving traffic.

## 4. Add the production domain

Add the custom domain to the web service and create the DNS records Render
shows. Wait for managed TLS to become active. Then add the exact HTTPS origin
to the Mapbox token allowlist. Keep `TRUST_PROXY_HEADERS=true` on Render so
per-IP abuse limits use the `CF-Connecting-IP` value written by Cloudflare.
The application ignores `X-Forwarded-For`, which Render can append to a value
supplied by the caller. Leave proxy trust disabled on platforms that do not
overwrite `CF-Connecting-IP` at a trusted edge.

## 5. Verify the release

Open these endpoints first:

```text
https://YOUR_DOMAIN/api/health
https://YOUR_DOMAIN/api/ready
```

Both should return `ok: true` and the Render Git commit. Then verify:

1. discovery text search and category filters;
2. current-location search at 10, 25, 50, and 100 km;
3. passwordless login email delivery;
4. ride creation and editing;
5. route upload, drawing, and download;
6. logout and session revocation.

Include a gravel/trail route in the smoke test: route it, wait for automatic
surface analysis, save, and reopen it. Check that unpaved overlays and climbing
survive. Review a known local trail instead of assuming every untagged road is
paved. If Mapbox Directions is enabled later, also test a route with more than
25 waypoints and its BRouter fallback.

Use the Render shell to run `/app/retki-migrate status` when investigating a
migration issue. Never run development seeding against production.

## First ride owner account

Request a login code with your email and verify it using the production email.
No development seed or database administrator account is needed. Any signed-in
user can create a ride; its creator owns and manages it. There are no organizer invitations or shared-management roles. New rides
start private. Add a date/start time/meeting point and a route if appropriate,
then use **Ride → Ride details and visibility** to publish it. Test an anonymous visit to the public
link before sharing it. Do not enable `DEV_AUTH_BYPASS` or run `make seed` in
production.

## Configuration after launch

Optional integrations are configured in the Render dashboard:

- `LAUNCHDARKLY_SDK_KEY` for targeted feature flags;
- `OTEL_EXPORTER_OTLP_ENDPOINT` and `OTEL_EXPORTER_OTLP_HEADERS` for Grafana
  Cloud or another OTLP backend;
- `OTEL_TRACE_SAMPLE_RATIO`, starting at `0.1`.

Keep application and datastore resources in the same region. The default
10-connection application pool is appropriate for one small web instance. Do
not raise it without checking PostgreSQL connection usage and query latency.
`GOMEMLIMIT=384MiB` gives Go a soft memory target below the 512 MB container
limit; it is not a hard process-memory ceiling. Measure memory/latency on this
plan before inviting public traffic.

## Routine releases and rollback

Merge to `main` after CI passes. Render performs the deployment automatically.
Documentation-only changes are excluded from application rebuilds.

For an application regression, roll back to the previous successful deploy in
Render. Database migrations are not automatically reversed. Schema changes
must therefore remain compatible with the previous application until a later
cleanup release.

Rotate a leaked credential in its provider first, replace it in Render, and
redeploy. Git history is scanned for secrets, but rotation is still required if
a real credential ever reaches a commit.

## Cost and operational checks

- Set Render spending notifications and a pipeline spend limit.
- Watch HTTP latency, 5xx responses, slow-request logs, PostgreSQL CPU/storage,
  and connection usage.
- The free Key Value instance can restart and lose counters. If rate-limit
  availability becomes an operational problem, upgrading it is the first
  optional cost increase. Its status is reported in `/api/ready`, but an outage
  does not take the whole web service out of rotation; protected actions fail
  closed while public reads continue.
- Increase PostgreSQL storage before it fills; Render storage cannot be reduced
  afterward.
- Paid Postgres on Hobby currently has a three-day point-in-time recovery
  window. Verify recovery is active; test restoring a new database before launch.
  Keep an encrypted off-provider export as well. Follow `operations.md` and
  `scripts/database-recovery.py`; never copy a database URL into logs or a command
  pasted into chat. [Render backup documentation](https://render.com/docs/postgresql-backups).

Use [`operations.md`](operations.md) for alert thresholds, slow-request
diagnosis, incident response, recovery, and scaling decisions.

Render references: [Blueprint specification](https://render.com/docs/blueprint-spec),
[deploy lifecycle](https://render.com/docs/deploys), and
[free-tier limitations](https://render.com/docs/free).

### Saved place search

`MAPBOX_GEOCODING_PERMANENT` defaults to `false`, including in the Blueprint.
Mapbox temporary geocoding results must not be cached/stored. Enable this setting
only after confirming permanent-geocoding eligibility and pricing. Requests then
use `permanent=true`; the server-only geocoding token never enters page data.
Manual stop placement and meetup address entry work while disabled. See
[Mapbox storage rules](https://docs.mapbox.com/api/search/geocoding/#storing-geocoding-results).


For the ordered launch decisions and acceptance checks, use
[launch readiness](launch-readiness.md#deployment-sequence). The GitHub uptime
workflow is hourly; set its repository variable and notifications explicitly.
Migration 30 retires a write-only legacy route-options table. Rollbacks to older
code that still writes it require recreating the table with the down migration;
see the schema compatibility note in that readiness plan.
