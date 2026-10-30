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

This branch uses Claude to plan rides and edit existing rides/routes. Add
`ANTHROPIC_API_KEY` to your ignored `.env.local` and restart the app.
`ANTHROPIC_MODEL` defaults to `claude-haiku-5-5`.

In the builder, open **Plan or edit a ride**. For example:

> Plan a 50 km road loop from Durand Coffee in Hamilton, through Dundas Driving
> Park outbound, with a café halfway and Bayfront Park on the return.

You can name destinations without knowing the distance: “Ride from Hamilton
to this café and back.” The router calculates the kilometres. A distance target
is optional when named stops determine the trip; controls offer **Let the stops
determine distance**.
Review the requirements, select the matching places, and choose **Find routes**.
For an unnamed café, choose a real mapped café near the requested part of the
preview, then include it and recalculate. Revise with requests such as “make it
60 km with less climbing, keep the stops” or “keep the first 20 km unchanged.”
Café detours preserve the unaffected portions of the preview. Named café results
must match the requested business and city. Distant stops shape the generated
loop rather than being appended to a local loop.
**Use this route** adds a new option; **Undo** removes it; **Save route** persists
it. The original stays intact. **Plan using controls** skips Claude entirely.
**Continue** keeps the original request and recent replies, including after
applying edits or switching route options. **New request** starts over.

Planning supports 5–150 km loops, road/mixed-surface/MTB preferences, up to four
ordered stops (including one unnamed café), independent quieter-road and less/more-climbing
preferences, and preservation of an initial route portion. Eligible saved loops
are additional candidates: only your own routes or published public rides,
with duplicates removed. They are route examples, not popularity/heatmap data.
Climbing preferences sample uphill-penalized and elevation-neutral routes within
the same request budget, then rank their measured climbing per kilometre. Neither guarantees a
specific elevation total or zero climbing. Both combine with quieter roads.

When a distance target is given, routes must be within 15% of it. Without one,
the planner builds a loop through the selected stops, up to 150 km. Loops
limit repeated roads by default. Unrequested out-and-return spurs are removed
from new plans; required stops and preserved route portions stay intact. An out-and-back must be explicitly requested
or enabled under **Adjust requirements**. Requirements that cannot fit together
produce an error rather than a route with missing stops. Café hours, road safety
and gravel coverage are not guaranteed. Point-to-point trip generation and
arbitrary road-by-road instructions are outside the planner's current scope.

The existing AI editing controls cover route appearance/names, variants,
sections, stops, circuit laps, reversal, loop closure and searched-place edits.
In ride admin, **Try AI** drafts details and one-off/repeating dates on the page
open. Every action is reviewed; AI cannot delete, publish or change access.

Each chat request makes one bounded Claude call, without automatic retries.
Selecting places and generating/rerouting previews make no additional Claude
calls. Geometry and saved-route data stay out of model context. Credentials stay
on the server. Public Photon place lookup is configurable with `PLACE_SEARCH_URL`.
Routing has a concurrency limit and at most four routing requests per generation;
unconstrained public results have a small 10-minute cache. Private saved-route
results are never shared through that cache. Run `make migrate` for the planning
lookup index. No AI SDK or new infrastructure is required.

Road planning and subsequent map edits share a stricter BRouter profile to exclude walking sections,
wrong-way riding and unsuitable trails, with preferences for less urban traffic.
Returned map tags are checked too, and loops with excessive backtracking are
rejected. Missing map tags and current conditions still require rider judgment.
The app uploads only the bundled routing rules to BRouter's `/profile` endpoint
and caches the temporary profile for six hours, replacing rejected profiles and
backing off persistent failures. This normally adds one setup request;
each generation still makes at most four routing requests. A custom BRouter
server must support profile uploads. The adapted profile and upstream MIT
license are in `internal/routes/profiles`.
