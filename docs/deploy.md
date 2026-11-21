# Deploy with Supabase and DigitalOcean

Use Supabase for PostgreSQL and DigitalOcean App Platform for the Go container.
Retki also needs a Redis-compatible service for production rate limits. Supabase
Auth, Storage, Realtime and client SDKs are not used; Retki handles sign-in itself.

## 1. Supabase connection

Create a dedicated project for Retki in a region near the app. In **Connect**,
copy the **Session pooler** PostgreSQL URI and set its SSL mode to `require`.
The URI uses the database password, not a Supabase API or service-role key.
Copy the dashboard's actual hostname and username; URL-encode special characters
in the password when constructing a URI manually.

| Connection | Use with Retki |
| --- | --- |
| Shared session pooler, port `5432` | Works over IPv4; suitable for the app and migrations |
| Direct, `db.<project-ref>.supabase.co:5432` | Suitable when the deployment has IPv6 or the project's IPv4 add-on |
| Transaction pooler, port `6543` | Do not use: Retki needs persistent session state and Strava `LISTEN` subscriptions |

Start with `DATABASE_MAX_CONNS=3` and `DATABASE_MIN_CONNS=0`. Strava adds one
separate LISTEN connection per app process, so budget four app connections plus
one temporary migration connection during deployment. Old and new app instances
may overlap during a rolling deployment; allow for both and Supabase's own usage.
Check the project's actual connection limit before increasing instance counts.

**Disable the Supabase Data API before creating Retki tables.** Retki accesses
PostgreSQL from Go, and its `public` tables contain accounts, sessions and tokens.
Its SQL migrations do not define Supabase RLS policies. Disabling the unused API
prevents a second access path around Retki's authorization. Use a dedicated
project so this setting does not affect another app.

Sources: [Supabase connections](https://supabase.com/docs/guides/database/connecting-to-postgres),
[disabling the Data API](https://supabase.com/docs/guides/api/securing-your-api#disable-the-data-api).

## 2. App Platform web service

Connect `munyac98/retki-go` at the release branch/revision you intend to deploy,
using the root `Dockerfile`. Start with one 512 MB instance and manual deployment.

| Setting | Value |
| --- | --- |
| Source directory | `/` |
| Dockerfile | `Dockerfile` |
| Run command | `/app/retki` |
| HTTP port | `3001` |
| HTTP health-check path | `/api/ready` |

For a custom domain, configure **Networking → Advanced networking and security**:
keep **Edge caching off** for the Strava SSE progress connection, and review/enable
**Enhanced threat protection** while testing normal app requests. DigitalOcean's
current SSE guidance requires disabling edge caching. These switches do not
replace our application rate limits.
[Edge settings reference](https://docs.digitalocean.com/products/app-platform/how-to/configure-edge-settings/).

App Platform handles HTTPS. The image contains the web app and migration binary;
Node is only needed to rebuild committed map assets during development.
Readiness checks PostgreSQL and Redis; `/api/health` only checks the web process.

Set these as **runtime** environment variables. Encrypt connection strings,
private keys and authentication headers in App Platform. Do not put them in Git
or build arguments.

| Variable | Value |
| --- | --- |
| `APP_ENV` | `production` |
| `PUBLIC_BASE_URL` | `https://retki.ca` |
| `HTTP_ADDR` | `:3001` |
| `SECURE_COOKIES` | `true` |
| `DEV_AUTH_BYPASS` | `false` |
| `DATABASE_URL` | Supabase session-pooler URI with `sslmode=require` |
| `DATABASE_MAX_CONNS` / `DATABASE_MIN_CONNS` | `3` / `0` |
| `REDIS_URL` | Your Redis-compatible provider's `rediss://` URI |
| `RESEND_API_KEY` | Login-email API key |
| `LOGIN_EMAIL_HOURLY_BUDGET` / `LOGIN_EMAIL_DAILY_BUDGET` | `100` / `500` shared UTC send-attempt caps |
| `EMAIL_FROM` | Sender on your verified email domain |
| `MAPBOX_PUBLIC_TOKEN` | Public token restricted to the app's allowed origins |
| `BROUTER_URL` | Routing endpoint approved for your production usage |
| `GOMEMLIMIT` | `320MiB` initially; a Go memory target, not a hard process limit |
| `RELEASE_SHA` | The deployed Git revision, when available |

Keep `TRUST_PROXY_HEADERS=false` unless a trusted edge overwrites and validates
`CF-Connecting-IP`; this setting is not a general DigitalOcean proxy switch.
Optional feature flags, Strava credentials and provider settings are in
[`.env.example`](../.env.example). For Strava use the production callback
`https://retki.ca/settings/strava/callback` and retain its encryption key outside
the database. See [Strava setup](strava.md).

## 3. Run migrations before the app release

Add a deploy-time job named `migrate` using the **same repository, revision and
Dockerfile** as the web service. Set its kind to `PRE_DEPLOY`, give it the encrypted
runtime `DATABASE_URL`, and use:

```sh
/app/retki-migrate up
```

The job needs only `DATABASE_URL`. It connects directly to PostgreSQL through the
chosen URI, applies pending embedded SQL migrations with Goose, and exits nonzero
on failure. The web process does not migrate automatically. Do not run migrations
in the Docker build or separately in every web replica. Serialize releases so
two migration jobs do not run against the same database at once.

In a running container's App Platform console, inspect the result with:

```sh
/app/retki-migrate status
```

You can also run from your checkout with `DATABASE_URL` already exported securely
in your terminal:

```sh
go run ./cmd/migrate status
go run ./cmd/migrate up
go run ./cmd/migrate status
```

`go run` does not load `.env`; `make migrate` does, and is intended for the local
development database. Double-check the target before a manual production run.
Do not paste individual SQL files into the Supabase editor or use `supabase db push`:
Goose owns this repository's migration history. Fresh projects run all migrations;
existing projects run only pending versions. Keep the history files intact.

If a migration fails, inspect the job log, correct the cause, then rerun it before
releasing the app. Earlier migrations may already have committed. Redeploying an
older app binary does not reverse schema or data changes.

Source: [DigitalOcean deploy-time jobs](https://docs.digitalocean.com/products/app-platform/how-to/manage-jobs/).

## 4. Domain and launch checks

Add `retki.ca` in App Platform and apply its supplied DNS records at your DNS
provider. Update Mapbox's allowed origins. Set the GitHub repository variable
`PUBLIC_BASE_URL=https://retki.ca` for the existing hourly uptime workflow; this
is separate from the app's environment variable.

Before directing users to the app:

- Confirm CI and the migration job pass; check `/api/health` and `/api/ready`.
- Test email sign-in, drawing, saving, reopening, variants, publishing and GPX.
- If Strava is enabled, test a small batch through the deployed proxy, including
  navigating away and reconnecting progress. Check that SSE is not buffered.
- Configure monitoring and **test alert delivery** using [operations](operations.md).
- Confirm Supabase backup/restore availability for your plan and test a restore
  into a separate database. Keep the Strava encryption key backed up separately.
- Confirm production terms and spending controls for routing, maps and weather.

Keep automatic deployments off until the release process gates on passing CI.
GitHub CI checks the code, then boots the production image against disposable
PostgreSQL/Redis to exercise migrations, bundled assets and outage recovery. It
does not deploy this app. Run the same check locally with `make test-container`.

Production serves canonical links, `/robots.txt` and a homepage-only
`/sitemap.xml`; it does not enumerate users' shared routes. Submit the sitemap in
Google Search Console after deployment; follow the [search setup guide](seo.md).
Account pages and nonproduction
deployments send `noindex`.

For a plain-language explanation of limits, scaling and browser storage, read
[scaling, spam and cookies](scaling-and-cookies.md). Proxy/IP verification, bot
challenges, account storage allowances and the consent/privacy review remain
launch tasks; do not treat the code-side limits as a completed abuse audit.
