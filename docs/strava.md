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
grant the additional permission. Choose **Import routes from Strava**, then
**Import copy** on a cycling route. The imported private copy opens in the builder.
Imports remain on the selection page instead of forcing navigation into the editor.
Use **Import selected** for checked routes or **Import all routes** to include every
page. **Load more routes** appends pages while preserving selections. Requests run
sequentially, show progress and per-route results, and stop on authentication or
rate-limit errors. **Stop after current** completes the in-flight request and leaves
remaining routes untouched. Leaving the page stops further requests; an in-flight
save may have completed, so retrying checks its stable source identity first.

New imports use a stable, user/account/Strava-route-specific creation key. Later
runs skip the existing Retki copy, including edited copies and copies the user
has deleted, rather than overwriting variants or recreating deleted routes.
Imports from before source tracking cannot be automatically associated and may
appear as new once. This is an import of missing copies, not two-way sync or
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

The route browser caches list pages in server memory for five minutes, separately
for each user/Strava account/page. It is bounded to 256 pages and physically evicts
entries using expiration timers. Responses are cloned so callers cannot mutate the
shared cached copy. **Refresh from Strava** explicitly clears the user's cache.
Reconnect and disconnect clear it; known missing routes or rejected credentials
invalidate it. An in-flight list request cannot repopulate cache after disconnect.
This cache contains route-list metadata, not tokens or GPX files.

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
