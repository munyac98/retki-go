# Launch readiness

Updated 2026-10-27. No remote push is authorized before gravel detection works.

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
  checks cover continuous gradients across disconnected pieces, style reload,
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
  selections remain intact and overview counts are not capped. Unauthorized
  picker access and late responses were checked with temporary fixtures.
- Existing database permission checks pass against the isolated test database
  after migration 26. Go race/vet checks and the strict mapper type/unused-symbol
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
