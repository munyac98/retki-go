# Retki

A side project for planning cycling routes and organizing group rides. Built with Go, PostgreSQL, Redis and Mapbox.

## Features

- Draw routes, create alternative versions, and import or export GPX files
- Explore elevation profiles, climbs, descents and estimated surfaces
- Add stops, route sections and circuit laps
- Schedule one-off and recurring group rides, then share a public ride page

Still a work in progress.

## Getting started

You'll need Go 1.26.10+ and Docker with Compose.

```sh
git clone git@github.com:munyac98/retki-go.git
cd retki-go
cp .env.example .env
```

Add your public Mapbox token to `MAPBOX_PUBLIC_TOKEN` in `.env`, then run:

```sh
make dev
```

Open [localhost:3001](http://localhost:3001). This starts the database and Redis, runs migrations, and loads demo data. You can sign in as `admin@example.test`; development sign-in codes appear in the terminal.

## Development

```sh
make test           # Go tests
make test-db        # Database tests
make generate       # Regenerate templates
make db-down        # Stop local services
```

Editing the map UI also requires Node.js 24+. Run `npm ci --ignore-scripts` and `npm run build:mapper` after changing its source.

## More info

- [Development setup](docs/onboarding.md)
- [Route builder](docs/route-builder.md)
- [Deployment](docs/deploy-ovh.md)

## Local AI experiment

This branch experiments with Claude for editing rides and routes. Add
`ANTHROPIC_API_KEY` to your ignored `.env.local` and restart the app.
`ANTHROPIC_MODEL` defaults to `claude-haiku-5-5` and can be changed there too.

Use **Try AI** in ride admin or the builder. Describe a change, review the proposed
edits, then confirm Create/Save, or choose **Edit form** first. Route drafts still
use the builder’s Save button. Follow-up questions have an inline answer field;
**New request** clears the conversation. For a weekly repeat without a start date,
the draft proposes the next matching weekday. A six-week repeat previews and
creates exactly six dates after confirmation.

Supported: ride details, new or edited dates/repeats, route assignment, route and
variant names, variant copies, line appearance, map labels, sections by kilometre,
stops by kilometre, existing circuit lap counts, reversal and loop closure. Admin changes target forms on the
current page; open the date or repeat editor to change an existing entry.
To move a finish or route through a named place, review the draft, click **Find places**,
select the correct match, then apply. The cycling router recalculates the path;
choose an entrance for parks. Place lookup uses the configurable `PLACE_SEARCH_URL`
(Photon’s public demo by default, for light experimentation). No extra Claude call
is needed to select a result. Whole-route repeated loops must become circuit sections
before moving their finish. Asking to return both/all variants to the start calculates
each return leg before applying the batch; a routing failure leaves every option unchanged.

Route changes apply together and undo together. Partially resolved route requests
show **Apply ready changes** alongside the remaining question; accepting a visible
proposal (including typing “yes”) uses no additional Claude call. Drafts expire if the underlying
form or route changes. Deletion, publishing, visibility, accounts, arbitrary road
planning and automatic terrain claims are outside the experiment.

Requests use one bounded API call, no automatic retries, short conversation history,
and per-user/server rate limits. Claude receives the current form values or a
compact route summary; route geometry is not sent to Claude. The key stays on the server. No database migrations or AI SDK.

The builder’s **Plan a ride · Experimental** panel is the first planning step:
choose a start, 5–150 km and road/mixed-surface preference, then preview a loop
before adding it as a new option. Existing routes are preserved and Undo removes
the addition. Save is still explicit. This uses BRouter’s native round-trip search,
with at most four routing calls, two results, one active planning job and a small
10-minute cache. It makes no Claude calls. Distance is approximate (candidates
must fall within 15% of the target); mixed-surface preference does not guarantee
gravel. Café stops, natural-language trip planning and saved-route reuse are not
implemented yet.
