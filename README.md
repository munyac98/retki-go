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

## Local AI form assistant

Add `ANTHROPIC_API_KEY` to your ignored `.env.local` and restart the app.
`ANTHROPIC_MODEL` defaults to `claude-haiku-5-5`.

In ride admin, **Try AI** drafts ride details and one-off or repeating dates.
Review the proposal, apply it to the form, then save. **Continue** keeps the
conversation; **New request** starts over. Each request makes one bounded
Claude call without automatic retries. Credentials stay on the server.

AI route planning is paused. The prototype is kept in
`web/mapper/route-assistant`; its integration is commented out in `main.tsx`
and its HTTP endpoints are unregistered in `internal/web/handler.go`.
Manual route drawing and editing remain available.
