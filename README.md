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

This branch experiments with Claude for repeat drafts and route colors. Add
`ANTHROPIC_API_KEY` to your ignored `.env.local` and restart the app.
`ANTHROPIC_MODEL` defaults to `claude-haiku-5-5` and can be changed there too.

Use **Try AI · Plan a repeat** on the ride page or **Try AI · Route color** in
the builder. Repeats fill the existing form for review and saving; colors apply
through normal undo/redo and still need Save route. Requests are rate limited,
use one bounded API call, and send no route geometry. No key is sent to browsers.
