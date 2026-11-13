# Retki

A cycling route builder. Draw a route, add variants, style it, then share a public page or download GPX. Built with Go, PostgreSQL, Redis and Mapbox.

## Features

- Draw routes on the map with no account needed, and import or export GPX
- Add named variants, stops, sections and circuit laps
- Explore elevation profiles, climbs, descents and estimated surfaces
- Colour routes with up to 8 colours (a blend, bands, or a ribbon of stripes), or by elevation
- Estimate ride time, check sunset, and see headwinds and weather along the ride
- Search for cafés, bakeries and food along the route and add a detour
- Sign in with an emailed code to keep a route library
- Publish a route to get a public page at `/r/{slug}`, with variant tabs and a GPX download, a comparison of options

Still a work in progress.

## Getting started

You'll need Go 1.27.4+ and Docker with Compose.

```sh
git clone git@github.com:munyac98/retki-go.git
cd retki-go
cp .env.example .env
```

Add your public Mapbox token to `MAPBOX_PUBLIC_TOKEN` in `.env`, then run:

```sh
make dev
```

Open [localhost:3001](http://localhost:3001) to start drawing. `make dev` starts PostgreSQL and Redis, runs migrations and starts the app. To save routes, sign in with any email; development sign-in codes appear in the terminal.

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
- [Architecture](docs/architecture.md)
- [Deployment](docs/deploy.md)

Optional [Strava account connections](docs/strava.md) support per-user linking, subscription checks and importing your cycling routes. Strava’s public API does not support saving planned routes.
