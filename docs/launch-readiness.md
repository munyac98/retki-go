# Launch readiness

Updated 2026-10-19. No remote push is authorized before gravel detection works.

## Locally verified

- Route revisions reject stale concurrent writes atomically. An interrupted first
  save can be retried without creating duplicates; changed retries conflict.
- The editor retains conflicting work, recovers older local drafts explicitly,
  and offers saving a new route without overwriting the original. Navigation
  warns about unsaved edits. Renamed editor URLs retain their stable identity.
- BRouter/OSM surface detection returns gravel, compacted, dirt, paved, rough,
  unpaved and unknown. Routing responses seed the surface cache. One public trail
  fixture returned 4.18 km tagged gravel with unknown coverage kept explicit.
- Existing database permission checks pass against the isolated test database.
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
