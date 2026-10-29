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
5. Repeat latency, concurrency and memory checks on the chosen VPS.
   Local measurements are not a production capacity guarantee.

Deployment/Git hosting, domain and production account setup remain separate
launch dependencies. Monetization, guided planning, Strava import, race features
and the language assistant remain outside the essential release scope.


## Deployment sequence

OVHcloud VPS is selected. Follow [the OVH runbook](deploy-ovh.md) for the
remaining account/DNS/credential inputs, automated server bootstrap and gated
GitHub deployment. No resources exist and no Git remote is configured yet.

1. Confirm hostname, Canadian VPS checkout total, login-email sender and a
   production-permitted routing/surface endpoint. Decide whether production
   starts empty or receives selected real rides; never copy development users
   or sessions.
2. Finish the known gravel/trail review before authorizing a remote push.
   Require all five CI checks on main. Deployment is disabled until
   `DEPLOY_ENABLED=true` and server configuration is complete.
3. Bootstrap Ubuntu 24.04, configure server-only credentials and initialize the
   encrypted off-server backup repository. Verify the administrator SSH login.
4. Deploy a candidate; test login, access isolation, route editing/deleting,
   import/export, named variants, profile interactions and known gravel trails,
   including a real phone.
5. Measure latency/memory on the actual VPS, verify a downloaded database
   restore, run public and SSH uptime checks and configure failure notifications.
   Complete a full replacement-host recovery rehearsal before treating recovery
   as proven. Local evidence is not hosted acceptance.
6. Share the URL after TLS, domain token restrictions, backups and billing alerts
   are checked. Record the deployed commit and a compatible rollback image.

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

## OVH deployment preparation — local evidence

The VPS automation includes a repeatable Ubuntu 24.04 bootstrap, restricted
SSH deployment account, private PostgreSQL/Redis, Caddy, root-only configuration,
encrypted off-server backup timers, weekly restore checks, immutable-image
publication and readiness/rollback handling. CD remains opt-in and inactive.

Local checks passed: Actionlint, ShellCheck, production-image build, isolated
Compose startup/readiness with the expected release marker, private port/resource
inspection, Caddy client-IP spoof rejection and a real dump/restore through
migration 30. A disposable Linux harness exercised invalid image rejection,
older-run rejection, failed migrations, readiness rollback, successful release
state, manual rollback, first-release recovery checks and stale backup detection.
These simulated registry/server failures; no real GitHub publication happened.

The bootstrap has not run on an OVH VPS. Real SSH restrictions, DNS/ACME, S3
upload/retention, provider costs, email delivery, routing/gravel matching and a
replacement-host recovery rehearsal still require hosted acceptance. Public map
layout was separately checked at desktop, phone portrait and phone landscape.

The follow-up hardening separates PostgreSQL's administrator password from the
non-superuser application owner. Initialization is repeatable, and all migrations
through 30, application readiness, logical backup and restore passed under those
permissions. Role creation and server-program execution were explicitly denied.
Replacement restore preserves application table ownership and refuses deployed,
running or nonempty targets. Simulated disk/memory pressure fails capacity checks.
Signal handlers clean up temporary backup/restore and SSH-key files. These are
local checks; actual VPS and off-server recovery acceptance is still outstanding.
See [the DevOps explanation](devops-overview.md) for each component and tradeoff.
