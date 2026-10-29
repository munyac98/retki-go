# Dead-code cleanup — 29 October 2026

This pass checked Go reachability (including command binaries and tests), mapper
module imports and exported symbols, stylesheet references, module dependencies,
and deployment/CI configuration. It does not prove that every reachable branch is
necessary or replace live workflow checks.

## Removed

- The unused route-count service/store methods and their interface/test stubs.
  The overview counter strip was already removed.
- The unused date-alternative read API and the write-only per-date alternative
  route mechanism. A date now assigns one saved route using one scoped update;
  named variants continue to belong to the saved route. The update also rejects
  deleted dates. It no longer opens a transaction to clear an unused join table.
- The retired `ride_date_route_options` table in migration 30. It has no runtime
  readers. Its down migration recreates an empty table, not the removed rows.
- The unused external-segment provider interface/module, host dirty-state wrapper,
  surface-label helper, Mapbox direction-type alias and deprecated marker-registry
  wrapper/types. Marker rendering now uses the existing `RendererImageRegistry`
  directly. Stored external references remain supported.
- Unread animation properties from section GeoJSON, obsolete heading aliases and
  unused console disclosure/responsive utility styles.

## Kept deliberately

- Older saved-route decoding and gradient-field stripping: existing files and
  local saved routes still need to open correctly.
- The 3D preview module: it is loaded dynamically under its feature flag.
- Database migration history, recovery/import commands and database-test helpers.
- Routing, surface detection, elevation, circuit and variant functionality.
- Configured optional telemetry and flag adapters: these are reachable integrations,
  not dead exports. No dependency was removed merely because an API key is absent.

## Verification

- `deadcode -test ./...` from the pinned `golang.org/x/tools` version reports no
  unreachable Go functions after cleanup. The analyzer was installed outside the
  repository; no application dependency was added.
- All 113 mapper modules were initially reachable through the editor/preview entry
  points. Export candidates were checked manually for dynamic imports before
  deletion. Strict TypeScript/unused-symbol checking and the Vite build pass.
- `go mod tidy -diff` produces no dependency changes.
- Existing race-enabled suites run against the separate database at migration 30;
  `go vet`, migration-version checks and template generation pass.
- A disposable browser fixture verifies date-editor route assignment, cross-ride
  and other-account rejection, and refusal to change a deleted date. An actual
  Mapbox SDK check verifies circuit colors and preservation after style reload.
- The production Docker image builds and reaches database/Redis readiness as a
  non-root user under a 512 MB memory limit and 0.5 CPU cap. This startup check
  does not establish hosted load capacity or verify email delivery.
- A bounded local public-read check returned 20/20 successful responses with four
  concurrent reads, p50 7 ms and p95 52 ms. This is a local observation, not a
  capacity claim for the hosted instance.

Docker build contexts now exclude private key files, database exports and local
credential/tool directories, as well as frontend source and documentation that
the runtime image does not use.

CI now checks generated templates as well as mapper assets. The optional GitHub
uptime workflow runs hourly instead of every 15 minutes to reduce recurring CI
usage; platform readiness checks remain separate.

Large but active files remain: the map renderer, builder and web handlers are
future candidates for focused extraction. Deleting them, or rewriting their
interfaces wholesale, would remove working behavior rather than dead code.
