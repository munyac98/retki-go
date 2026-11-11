# Deploy on DigitalOcean App Platform

Retki runs as one Docker web service, with external PostgreSQL and Redis.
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
for optional permanent geocoding and form-assistant credentials. Retki currently
requires Redis in production; it stores rate limits, not accounts or routes.

PostgreSQL must support `cube`, `earthdistance` and `pg_trgm`. Aiven Free and
Upstash Free are the initial database choices; provision them separately and
choose nearby regions where available. Confirm current limits in their consoles.
For Aiven, use its TLS connection details and CA verification settings. Use a
migration account that can create the required extensions and application schema.

## Migrations and deployment

Add a pre-deploy job using the same repository, Dockerfile and `DATABASE_URL`.
Its run command is:

```sh
/app/retki-migrate up
```

Run migrations before starting the new web release, not during the image build.
Do not run the development seed in production. Start the app and verify:

- `/api/health` and `/api/ready` return HTTP 200.
- Email sign-in works, and an owner can create, save and reopen a route.
- Public ride pages, routing and surface detection work.
- Memory remains below the instance limit during normal use.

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
