# Strava connections

Signed-in users can connect their own Strava account at `/settings/connections`,
check their subscription and disconnect/revoke the connection. The integration
requests only the `read` OAuth scope. It does not request activity access, upload
activities, or send planned routes to Strava.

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

1. Register an application at <https://www.strava.com/settings/api> and configure
   its callback domain. Developer access/capacity is controlled by Strava.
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
