# Organizer setup and admin cleanup

Updated 2026-10-29. This pass reduces work, rather than adding another admin tool.

- New ride: name and city, initially private. Description and publication live in
  Settings; creating a public ride before it has a date/meeting point was an
  impossible path through the old form.
- Overview: next ride and a short upcoming list. Removed the four-counter strip
  and its route-count query; repeats are no longer fetched for this page.
- Settings: ride details and visibility. No date, repeat, route-library or access
  list queries. The same existing ownership checks still govern changes.
- Organizer invitations, access lists and shared-management roles have been removed.
  Ride owners and platform administrators retain management access.
- Date editor: status stays visible beside start time; timezone is separate. Existing
  distance/climbing estimates open automatically when there is no mapped route.
  Form columns align at the top instead of stretching select fields downward.
- Schedule: retains repeats, month disclosures, one-off dates and route assignment.
  Route library retains search, filters and pagination.
- Meetup/route-picker JavaScript loads only on schedule/date-edit pages that use
  it. Removed styles/helper code for the deleted counter strip.

Remaining worthwhile work is database pagination of the management schedule:
`ListDates` still selects up to 500 dates oldest-first, then the console filters
upcoming dates in memory. Long histories can crowd upcoming dates out of that
window. This should become a paged upcoming query with separate history access,
not an increased limit or another frontend filter. Existing schedule month
collapsing changes presentation, not this database limit.

The application remains one Go service with PostgreSQL and Redis-compatible rate
limits. See [hosting](hosting.md) for cost assumptions and provider decisions;
launch setup does not require Terraform or a separate frontend deployment.

Migration 28 drops retired invitation/grant tables. It leaves rides, routes, dates
and accounts intact. Rolling it back recreates empty access tables; it does not
restore retired grants. Legacy import reports source grants as skipped and needs
its existing `--allow-lossy` opt-in to apply an import containing them.
