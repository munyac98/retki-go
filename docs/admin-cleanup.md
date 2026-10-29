# Organizer setup and admin cleanup

Updated 2026-10-29. This pass reduces work, rather than adding another admin tool.

- New ride: name and city, initially private.
- **Ride** combines the former Overview, Schedule and Settings pages. One-off
  setup comes first: date, time, title, meeting point, optional saved route and
  notes in one form. Assigning a route happens in the same database statement as
  creating the date; a route from another ride cannot be attached.
- Upcoming rides use one monthly agenda, without a duplicate next-ride card or
  counter strip. Repeating rides have their own optional form on this page.
- Ride details and visibility live in a collapsed section below the agenda;
  **Publish ride** opens it directly. Old schedule/settings links redirect here,
  preserving repeat-edit links. Failed submissions retain the entered fields.
- **Routes** remains separate for drawing, importing and reusing maps, with
  search, filters and pagination. A saved route needs neither a date nor a repeat.
- Organizer invitations, access lists and shared-management roles have been removed.
  Ride owners and platform administrators retain management access.
- Date editor: status stays visible beside start time; timezone is separate. Existing
  distance/climbing estimates open automatically when there is no mapped route.
  Form columns align at the top instead of stretching select fields downward.
- Meetup/route-picker JavaScript loads on ride setup/date-edit pages that use
  it. Removed styles/helper code for deleted overview cards and tables.

For a single event, open the ride, choose **Add a one-off ride**, fill in the
meeting point and optionally select a saved route, then **Create one-off ride**.
For a map without an event, use **Routes → Draw a route** or **Import GPX**.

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

Removal actions use **Delete** consistently and open a modal confirmation before
changing a ride, route or date. The ride header has a delete icon; dates have one
in their agenda row; route cards have one beside download. Repeat deletion uses the same modal, describing which future dates it removes.
Cancel, Escape or the backdrop dismisses it without changes and restores focus.
Existing confirmation pages remain available without JavaScript. **Cancel** keeps
a date visible so riders can see the cancellation. **Delete date** removes it.
Deleted repeating occurrences stay excluded after repeat edits and automatic
horizon refreshes. Deletion is soft deletion internally, not a permanent data
purge; the UI does not promise an undo or restore facility. Migration 29 adds a
small partial index for excluded occurrences without changing existing data.

Management saves now show one-time, dismissible confirmations after successful
ride/date/repeat changes, route uploads and deletions. Pending submissions show
“Saving…” and prevent accidental duplicate submissions. Validation errors receive
focus and scroll into view. Confirmation messages carry only fixed message codes
and a destination in a short-lived HttpOnly cookie; submitted names and details
are not stored there. Existing form redirects and no-JavaScript saves still work.
