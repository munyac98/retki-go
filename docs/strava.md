# Strava connections

Signed-in users can connect their own Strava account at `/settings/connections`,
check their subscription and disconnect/revoke the connection. The integration
requests `read` and `read_all` OAuth scopes so private routes can be imported. It does not request activity access, upload activities, or send planned routes to Strava.

## Route syncing limitation

Strava's published route API only supports reading, listing and exporting routes.
Its upload endpoint creates completed activities, not planned routes. Neither a
subscription nor account linking provides route-write access. A supported
route-write endpoint or partner agreement is needed before implementing automatic
sync. The UI states this limitation and does not offer an unusable sync button.

Retki's existing GPX export supports individual variants, including repeated laps.
Until route-write access exists, users can export each variant and import it into
Strava manually. If approved route-write access becomes available, map each
`(user ID, Retki route ID, stable variant ID)` to its own remote route ID and saved
content revision; do not identify variants by display name or list position.

## Server configuration

1. Register an application at <https://www.strava.com/settings/api>. Localhost
   and 127.0.0.1 callbacks are already allowlisted; no callback-domain change is
   needed for local testing. For deployment, configure your actual callback domain. Developer access/capacity is controlled by Strava.
2. Set `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` in the server environment.
3. Set `STRAVA_REDIRECT_URL` to
   `https://your-domain/settings/strava/callback`. HTTP is accepted only for
   localhost development, e.g. `http://localhost:3001/settings/strava/callback`.
4. Generate a key with `openssl rand -base64 32`. Store it as
   `STRAVA_TOKEN_ENCRYPTION_KEY` in your environment/secret manager, outside
   PostgreSQL. Do not commit it. Back it up separately from database backups.
5. Run `make migrate`, restart the server and open Connections in the library.

Without configuration, the account connection is unavailable. Partial or invalid
configuration fails startup instead of storing credentials without encryption.

## Storage and lifecycle

Access and refresh tokens are encrypted together with AES-256-GCM using a fresh
nonce for each write. Authenticated additional data binds ciphertext to the Retki
user ID, so moving a token blob to another user fails decryption. No client secret,
OAuth authorization code, athlete name, location or activity data is stored in the
connection tables. Athlete IDs, subscription status and the last-check time are
stored as connection metadata. OAuth states are random, stored hashed, expire
after ten minutes and are checked against an HttpOnly, SameSite=Lax browser cookie
and the signed-in user before token exchange.

A PostgreSQL transaction-scoped per-user lock serializes token refresh, reconnect
and disconnect across app processes. Rotated refresh tokens are persisted before
requesting profile data, so a profile outage does not roll them back. Subscription
status uses Strava's `summit` field; a missing field is unknown, not a free account.
The settings page reads the last recorded status; **Check subscription** fetches a
fresh profile and refreshes expiring access tokens as needed. A reconnect recovers
from revoked access.

Disconnect revokes tokens at Strava before removing the local record and pending
OAuth state. On remote failure the connection stays present and the user can retry.
OAuth callbacks are excluded from HTTP tracing; callback responses use no-store
and no-referrer. Client errors do not contain response bodies or credentials.

Changing the encryption key requires re-encrypting existing connection records
with the previous key, or revoking and reconnecting accounts. There is no automatic
key rotation. Losing the key makes stored tokens unrecoverable.

## Verification

`go test -race ./...` covers encryption, user binding, tampering, configuration,
HTTP error redaction, callback authentication and missing browser state.
`make test-db` additionally covers per-user state/replay prevention, encrypted
storage, token rotation despite profile failure, concurrent refresh, subscription
updates and remote revocation/disconnection using a local Strava test server.

A real OAuth connection still requires your app credentials and a permitted
Strava athlete. Tests do not contact Strava or create real account connections.

Sources:
- <https://developers.strava.com/docs/authentication/>
- <https://developers.strava.com/docs/reference/#api-Routes>
- <https://developers.strava.com/docs/getting-started/>

## Test route importing locally

Set these in your untracked `.env` (never paste secrets into chat):

```dotenv
STRAVA_CLIENT_ID=<your Strava app client ID>
STRAVA_CLIENT_SECRET=<your Strava app client secret>
STRAVA_REDIRECT_URL=http://localhost:3001/settings/strava/callback
STRAVA_TOKEN_ENCRYPTION_KEY=<output of openssl rand -base64 32>
```

Run `make migrate`, restart with `make run`, sign in to Retki, and open
<http://localhost:3001/settings/connections>. Connect Strava and allow access to
private routes. If connected before route imports were added, click Reconnect to
grant the additional permission. Choose **Import routes from Strava**, then select
routes across pages or choose **Import all**. The server owns the batch and keeps
working after navigation or a restart. Progress, quota waits and failure reasons
remain available on the import page. See **Durable imports** below for controls,
configuration and operational details.

New imports use a stable, user/account/Strava-route-specific creation key. Later
runs skip the existing Retki copy, including edited copies and copies the user
has deleted, rather than overwriting variants or recreating deleted routes.
Older imports are matched conservatively by exact owner, name, ride type and
geometry; edited legacy imports without source identity can still require review. This is an import of missing copies, not two-way sync or
an automatic overwrite of changes made in Retki.

Import requires a continuous GPX track/route with 2–10,000 points and a file no
larger than 8 MiB. Invalid, disconnected or oversized geometry is rejected rather
than silently simplified or joined. Only routes owned by the connected Strava
athlete can be imported. Imported geometry is stored like other Retki routes,
private to the importing user until explicitly published.

Strava may initially limit a new developer app to its owner's athlete account.
Test with the same Strava account that registered the app; additional users need
the app's athlete capacity expanded in Strava's developer settings.

## Route-list caching and retention

The browser reads a private PostgreSQL catalogue with a five-minute expiry and a
10,000-entry per-account bound. Refresh discovery fetches provider pages directly
through the shared request budget, rather than reusing an older memory page.
Expired names/metrics are not served and minute maintenance removes them. Known
unavailable/forbidden routes are removed during outcome persistence; disconnect
and reconnect invalidate catalogue metadata. Durable source IDs and job checkpoints
remain separate, so expiring a list cannot erase an import batch.

Strava's API Policy §6.2 permits a transient cache of no more than seven days and
requires removal of data known to be unavailable. §§5.5, 5.7 and 6.2 also restrict
indefinite storage of API-derived data. The short-lived browser cache and explicit
saved Retki copies are distinct storage paths, but that architectural distinction
is not an automatic exemption from those terms. Permanent retention of imported
API data, derivative edits and publication need clarification/approval from Strava
before production release. Current imported copies remain ordinary private Retki
routes; disconnect currently removes credentials/cache, not those copies. Do not
represent that retention model as approved. Users' personal export rights and
other companies' integrations do not establish Retki's API permissions.

Source: <https://www.strava.com/legal/api_policy> (sections 5.5, 5.7, 6.2, 6.6 and 7.4).

## Older imports

The first importer used a new random key on each page load. Bulk sync uses a
stable key per Retki user, Strava athlete and Strava route. When that key is new,
imports reuse an older random-key route only if owner, name, ride type and full
geometry match exactly. Existing edits, variants and public links are preserved.
The key is adopted transactionally so concurrent sync tabs cannot create copies.
Older imports with changed names or geometry cannot be identified automatically,
because the original importer did not retain their Strava source IDs.

## Durable imports

Route imports now run as PostgreSQL-backed jobs, not browser request loops. Apply
migrations 36 and 37 before starting this version. Workers and one PostgreSQL
LISTEN connection start with the Go server whenever Strava is configured.

The import screen uses a 20-row table, server-side search over the temporary
catalogue, and selection across pages. **Refresh list** builds that catalogue in
the background. The screen explicitly marks incomplete/expired results; it never
claims a partial search covered the full account. **Import all** independently
scans all Strava pages on the server, checkpoints each page and freezes the IDs
once discovery finishes. A scan is bounded to 500 pages / 10,000 IDs. Strava's API
cannot provide an atomic snapshot if routes change during discovery.

Starting a batch persists its IDs before returning HTTP 202. Duplicate starts
return the existing batch; a different selection gets HTTP 409 with the active
job so it cannot silently replace queued work. Cancel remaining prevents new
items and lets the current item finish. Resume requeues cancelled/interrupted
work. Retry failed can target individual source IDs or all failures; successful
items stay completed. Server restarts recover expired leases automatically.

A job records its Strava application, owner, athlete and connection generation.
Reconnect/disconnect fences in-flight work in the same transaction as the
connection change. Resuming requires the same athlete and current permissions.
Imports preserve existing Retki routes, edits and variants. Deleted copies retain
their source identity and are skipped instead of being recreated.

`route_sources` retains the original provider, account and route IDs separately
from Retki UUIDs. IDs are strings in browser JSON, including IDs above JavaScript's
safe integer range. The import screen links directly to the original Strava route.
Existing stable-key imports are associated without downloading again. Older exact
legacy matches retain the existing conservative owner/name/type/geometry matching.

Route creation, source association, item outcome and progress event commit in
one transaction. A crash cannot leave a saved route with an unrecorded outcome.
Workers use 90-second fenced leases and 40-second operation deadlines; they do not
hold database connections or locks while downloading route details/GPX. Shared
worker-slot leases enforce the concurrency cap across app instances. Accounts
alternate work by oldest last-worked time, with one active batch per account.

### Shared request budget

All v3 API reads, including browsing, athlete status and exports, use one durable
budget keyed by Strava client ID. OAuth token/revocation requests remain separate
because Strava does not report the same API budgets for those endpoints.

Before an API request, PostgreSQL atomically reserves one unit in each overall
and read allowance, for both short and daily windows. Response headers reconcile
limits/usage; outstanding reservations are conservatively accounted for. Stale
responses cannot reduce usage or poison a new window. Missing headers and
ambiguous delivery never create unlimited capacity. A 429 blocks the shared
budget; jobs store a resume time instead of retrying continuously. Short windows
reset at quarter-hours and daily windows at midnight UTC, with a two-second safety
margin. The import panel displays shared allowances and reset times.

Bootstrap values are configurable and replaced by actual response limits:

```dotenv
STRAVA_SYNC_WORKERS=2            # 1–8 globally leased slots; use the same value on all instances
STRAVA_SYNC_MAX_ATTEMPTS=5       # 1–10 automatic temporary-failure attempts
STRAVA_INTERACTIVE_RESERVE=5     # units kept in each allowance for interactive calls
STRAVA_OVERALL_SHORT_LIMIT=200
STRAVA_OVERALL_DAILY_LIMIT=2000
STRAVA_READ_SHORT_LIMIT=100
STRAVA_READ_DAILY_LIMIT=1000
```

Temporary provider/network/database failures use capped exponential backoff with
jitter, starting around two seconds and capped at 75 seconds including jitter.
Quota waits, reconnection waits and interrupted shutdowns do not consume the
failure-attempt allowance. Permanent permission, removed-route and invalid-GPX
failures retain actionable codes/messages and do not retry automatically.

### Progress and retention

One dedicated LISTEN connection per process wakes bounded browser subscriptions.
Notifications contain only an opaque job ID; authenticated reads supply private
state. SSE subscribes before reading its first snapshot and periodically reloads
state, so missed notifications and listener reconnects cannot lose progress.
Snapshots include per-job versions; the browser ignores older versions. History
is available at `/api/strava/jobs/{id}/events?after={jobVersion}` with a current
snapshot and bounded, ordered events. All job reads, controls and streams check
ownership. Streams use bounded write deadlines, a 25-second lifetime and automatic
reconnection so authentication is regularly checked. Each process permits at most
five streams per user and 500 streams total.

Signed-in pages show one aggregate completion notice with a link to the batch.
Dismissal is persisted, so refreshes do not announce the same completed batch
again. Failure details remain available in import history. No per-route toasts.

Expired catalogue names/metrics stop being served immediately and are deleted by
minute maintenance. Catalogue lifetime is five minutes; discovery can extend live
entries, with a maximum 10,000 entries per account. Raw GPX downloads are not
stored in job records. Events expire after seven days, and finished job/item
history after 30 days. Source identities remain with their saved routes, including
soft-deleted imports. These mechanics do not resolve the separate provider-policy
questions about long-term imported route retention or publication after disconnect.

### Operating and testing

The existing OTLP exporter receives `retki.sync.attempts` (by safe outcome code),
`retki.sync.duration`, `retki.sync.oldest_queued_seconds`, `retki.sync.items` (by
state), and `retki.strava.quota_remaining` (by budget). Structured attempt logs
include job/source IDs, stage, attempt, HTTP status, duration and error code; they
exclude credentials, raw GPX, route names, coordinates and unrestricted response
bodies. Failed persistence and listener/maintenance problems are logged explicitly.

Allow one extra database connection per process for LISTEN, in addition to
`DATABASE_MAX_CONNS`. Keep the worker count consistent across deployments. For a
provider outage, confirm retry times advance and calls stop at the configured
attempt cap. A quota wait should have a reset time and resume without intervention.
For a worker crash, expect recovery after its 90-second lease expires.

Configure alerts in the deployment's OTLP monitoring backend for repeated
`service_unavailable` outcomes, listener/maintenance errors, pending work with no
worker attempts, and an oldest queued age that keeps increasing outside quota or
reconnection waits. Alert delivery depends on the deployment's monitoring backend
and destination; this repository does not contain those account credentials.

Run `make test-db`, then `TEST_DATABASE_URL=... go test -race ./...`,
`npm run check:async`, `npm run check:mapper`, and `npm run check:history`. Tests use
fake provider servers and the separate test database. They cover concurrent start
requests, global worker limits/fairness, source-ID precision, durable discovery,
lease and connection fencing, rollback on final-event failure, bounded retries,
quota reservations/resets, cancellation/resume, owner isolation, SSE and history.
Real OAuth and a small controlled import remain the final provider integration
check; do not deliberately exhaust the production API budget.
