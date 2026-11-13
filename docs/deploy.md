# Deploy on DigitalOcean App Platform

Retki can run as one Docker web service, with external PostgreSQL and Redis.
The Dockerfile includes the app, database migration command and health check.
Node.js is only needed to rebuild the committed map assets during development.

## App settings

Connect `munyac98/retki-go`, branch `main`, using the root `Dockerfile`.
Use one 512 MB web-service instance initially. Set:

| Setting | Value |
| --- | --- |
| Source directory | `/` |
| Dockerfile | `Dockerfile` |
| Run command | `/app/retki` |
| HTTP port | `3001` |
| HTTP health-check path | `/api/ready` |

The HTTP port must match `HTTP_ADDR`. App Platform manages HTTPS and routing.
The Docker health check uses `/api/health`; readiness additionally checks
PostgreSQL and Redis. Configure the App Platform HTTP check explicitly.

## Runtime environment

Set these in App Platform's environment settings. Mark connection strings and
API keys as encrypted secrets, available at runtime rather than build time.
Never put actual credentials in the app specification or Git.

| Variable | Value |
| --- | --- |
| `APP_ENV` | `production` |
| `PUBLIC_BASE_URL` | `https://retki.ca` (HTTPS origin for canonical links and sitemap) |
| `HTTP_ADDR` | `:3001` |
| `SECURE_COOKIES` | `true` |
| `DEV_AUTH_BYPASS` | `false` |
| `DATABASE_URL` | PostgreSQL provider connection string with TLS |
| `DATABASE_MAX_CONNS` | `3` |
| `DATABASE_MIN_CONNS` | `0` |
| `REDIS_URL` | Redis provider's `rediss://` connection string |
| `RESEND_API_KEY` | Login-email API key |
| `EMAIL_FROM` | Sender on your verified email domain |
| `MAPBOX_PUBLIC_TOKEN` | Public token restricted to your app's allowed origins |
| `BROUTER_URL` | Endpoint approved for your routing and surface-analysis usage |
| `GOMEMLIMIT` | `320MiB`, an initial Go memory target rather than a hard process limit |

Set `RELEASE_SHA` to the deployed Git commit when available. See `.env.example`
for optional settings such as permanent geocoding. Retki currently
requires Redis in production; it stores rate limits, not accounts or routes.

Use a PostgreSQL service and a Redis-compatible service in nearby regions. Confirm
connection limits, TLS settings, persistence and backups with your chosen providers.
The migration account must be able to create the application schema; no additional
PostgreSQL extensions are required.

If Strava is configured, the Go process also runs its import workers, maintenance
loop and one dedicated PostgreSQL listener. Count that listener in the provider's
connection budget **in addition to** `DATABASE_MAX_CONNS`, for every app instance.
Use the same `STRAVA_SYNC_WORKERS` value across instances. Shared database leases
and quota reservations coordinate their work. See [Strava](strava.md).

## Migrations and deployment

Add a pre-deploy job using the same repository, Dockerfile and `DATABASE_URL`.
Its run command is:

```sh
/app/retki-migrate up
```

Run migrations before starting the new web release, not during the image build.
Start the app and verify:

- `/api/health` and `/api/ready` return HTTP 200.
- Email sign-in works, and an owner can create, save and reopen a route.
- Anonymous routing, a route save, publishing and the public `/r/{slug}` page work.
- Memory remains below the instance limit during normal use.
- If enabled, a small Strava batch continues after navigation, reports failures
  clearly and reconnects its progress stream. Confirm the proxy forwards SSE
  without buffering; the server bounds and regularly reconnects each stream.

GitHub CI runs secret scanning, vulnerability checks, tests, template/map checks,
migrations and the Docker build. It does not deploy the app. Initially deploy
manually in App Platform after CI passes. Enable automatic deployments only when
its behavior matches your chosen release process; a push alone is not proof
that CI passed.

## Domain and backups

Add your domain in App Platform, then create the exact DNS records it supplies
in Route 53. Domain registration and DNS can stay there. Update Mapbox's allowed
origins for both your custom domain and any development hostname you use.

Provider backups are separate from app deployment. Confirm retention and restore
availability for your database plan, retain a private off-provider PostgreSQL
export before risky migrations, and test restoring into a separate database.
Rolling back the app does not reverse database migrations. See
[operations](operations.md) for ongoing checks.

References: [App Platform setup](https://docs.digitalocean.com/products/app-platform/getting-started/deploy-sample-apps/),
[health checks](https://docs.digitalocean.com/products/app-platform/how-to/manage-health-checks/),
[pre-deploy jobs](https://docs.digitalocean.com/products/app-platform/reference/app-spec/).

### Search indexing

Production serves `/robots.txt` and `/sitemap.xml` using `PUBLIC_BASE_URL`.
The sitemap lists the builder homepage; it does not enumerate shared routes.
Published route pages remain indexable, with canonical URLs for their variants.
Account pages, APIs, GPX downloads and rendered errors send `noindex`.
Every nonproduction deployment sends `noindex` and disallows crawling.

After deploying, verify `https://retki.ca` in Google Search Console, submit
`https://retki.ca/sitemap.xml`, and inspect the homepage URL. These changes make
pages discoverable; indexing and rankings remain the search engine's decision.
