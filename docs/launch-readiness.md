# Launch readiness

Updated 2026-10-29. No remote push is authorized before gravel detection works.

## Locally verified

- Route revisions reject stale concurrent writes atomically. An interrupted first
  save can be retried without creating duplicates; changed retries conflict.
- The editor retains conflicting work, recovers older local drafts explicitly,
  and offers saving a new route without overwriting the original. Navigation
  warns about unsaved edits. Renamed editor URLs retain their stable identity.
- Save identity/drafts have one owner. Edits during a pending save remain dirty;
  storage errors do not negate a successful server save. Browser Back shows newly
  saved routes, and stale recovered drafts cannot overwrite a newer server revision.
- Modern graph documents are authoritative; geometry, circuit totals and variant
  summaries derive on the server. Round trips cover reverse traversals, variants,
  annotations, heights including zero, circuits and editing uploaded GPX files.
- Editor/public previews share typed profile, analysis and surface tools. Actual-SDK
  checks cover solid variant colors, style reload,
  geometry restoration and public climb selection/camera reset.
- Ride forms preserve submitted edits after validation failures and retain secondary
  fields while collapsed. New dates inherit an existing ride timezone.
- BRouter/OSM surface detection returns gravel, compacted, dirt, paved, rough,
  unpaved and unknown. Routing responses seed the surface cache. One public trail
  fixture returned 4.18 km tagged gravel with unknown coverage kept explicit.
- Provider transport failures do not expose credential-bearing URLs or private
  query coordinates. Startup rejects secret Mapbox tokens in the browser-token
  slot. Saved-place geocoding requires explicit permanent-mode opt-in; defaults
  do not create permanent-geocoding requests.
- Route-library pagination/search was checked against 105 temporary routes. A
  generated count avoids JSON-graph reads for listing badges. Missing elevations
  no longer fabricate climbing totals or repeated-circuit ascent.
- Route assignment searches the full library in small metadata pages; older
  selections remain intact without relying on the initial picker page. Unauthorized
  picker access and late responses were checked with temporary fixtures.
- Existing database permission checks pass against the isolated test database
  after migration 30. Go race/vet checks and the strict mapper type/unused-symbol
  check pass; the frontend lockfile rebuilds cleanly. The runtime dependency audit
  reports no known vulnerabilities.
- A private local backup restored successfully into a disposable database, which
  was then removed. Recovery tooling refuses the live application database.
- Bounded HTTP and long-route browser performance checks have recorded baselines;
  appearance edits avoid rebuilding the large route geometry sources.
- A read-only release check and optional scheduled uptime workflow are available.
- Provider comparison uses synthetic public fixtures and never prints tokens or
  coordinates. No event bus or extra application service is required here.

## Still required on the hosted release

1. A real-phone pass for drawing/dragging, annotations, variants, failed saves,
   recovery, profile interaction and GPX use on an intended device. Headless touch
   emulation is useful evidence but does not replace this.
2. Manual corridor review for representative road, gravel, trail, rural and steep
   routes, including long routes and disconnected networks. Confirm a routing/
   surface provider arrangement appropriate to production volume and privacy.
3. Configure backup retention, encrypted off-host storage and a restore drill for
   the actual hosted database. Local recovery is verified; hosted recovery is not.
4. Set `PUBLIC_BASE_URL` after a deployment exists, enable failure notifications,
   run the uptime workflow, and check platform storage/memory/error alerts and
   provider-spend controls. Files in Git do not activate these services.
5. Repeat latency, concurrency and memory checks on the chosen small Render plan.
   Local measurements are not a production capacity guarantee.

Deployment/Git hosting, domain and production account setup remain separate
launch dependencies. Monetization, guided planning, Strava import, race features
and the language assistant remain outside the essential release scope.


## Deployment sequence

The prepared default is the existing Render Blueprint: one paid Go web instance,
paid PostgreSQL with 1 GB storage, and free Key Value in Ohio. The planning
baseline is approximately US$13.30/month before tax and external usage; confirm
the dashboard estimate before purchase. See [hosting assumptions](hosting.md)
and [the exact deployment procedure](deploy-render.md). Terraform is unnecessary
for these three resources.

1. **Resolve inputs before provisioning.** Confirm Render versus a self-operated
   VPS, production domain, verified login-email sender, and a production-permitted
   BRouter endpoint. Routing and gravel detection depend on that endpoint; an
   unconfirmed public development server is not a launch guarantee. Decide whether
   production starts empty or receives selected real rides/routes. Do not copy
   demo/test users, development sessions or seed records.
2. **Approve the release for Git hosting.** Finish the known gravel/trail corridor
   review, then authorize a remote push. Require `secrets`, `verify`, `mapper`,
   `migrations` and `container` checks. This cleanup added a generated-template
   consistency check. No remote push is implied by this plan.
3. **Provision one environment.** Apply `render.yaml` only after reviewing the
   bill. Enter private credentials in Render, restrict the public Mapbox token
   to the production origins, and leave permanent geocoding/3D/optional external
   integrations off initially. Do not run the development seed. The pre-deploy
   command applies migrations before the service becomes ready.
4. **Smoke-test the hosted candidate.** Verify login/email, ownership isolation,
   a one-off ride, repeats, route save/edit/delete confirmations, imports/exports,
   named variants, profile/climb interaction and gravel detection on a known
   trail. Include a real phone. Check anonymous public pages separately.
5. **Measure and protect it.** Run `go run ./cmd/checkrelease -url https://DOMAIN`
   from an external machine. Check memory and database connections on the actual
   512 MB web/256 MB database plans; local latency does not establish capacity.
   Confirm paid-Postgres recovery, complete a hosted restore drill, and arrange
   encrypted off-host exports with retention. Configure spend/error/storage
   notifications before sharing the URL broadly.
6. **Connect the domain and launch.** Verify TLS and token origin restrictions,
   set the GitHub `PUBLIC_BASE_URL` variable and failure notifications, and run the
   hourly uptime check manually once. Record the deployed commit and a rollback
   candidate. Application rollback does not reverse schema changes.

Migration 30 removes an unread legacy table. The previous application's route
assignment handler still writes that table, so rolling back across migration 30
requires its down migration before using that older handler. No production
release exists yet; the first release should use the cleaned schema and code
together. A private local database export is retained before the local migration.

The management agenda still uses the existing 500-date oldest-first query, as
recorded in [admin cleanup](admin-cleanup.md). Before clubs accumulate long
histories, replace that with a bounded upcoming query plus separate history
access. Public date paging and route-library paging are separate and remain in
place. This is a known query-design follow-up, not completed database pagination.

See [the cleanup audit](dead-code-audit.md) for the exact removals and evidence.
