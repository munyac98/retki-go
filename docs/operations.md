# Operations

Deployment and Supabase migrations are covered in [deployment](deploy.md).
For the reasoning behind the protections and cookie inventory, see
[scaling, spam and cookies](scaling-and-cookies.md).

## Observability for the first release

Use App Platform's logs and resource insights, plus Grafana Cloud Free for the
existing OpenTelemetry metrics/traces and an external availability check.
This avoids running a monitoring server alongside the app. Datadog is an
alternative, but its trial is not a free production logs/APM plan; check its
separate ingestion and retention charges before enabling it.

Retki already provides:

| Signal | Where it goes |
| --- | --- |
| JSON startup, error and slow-request logs with request/release context | Standard output, visible in App Platform logs |
| `/api/health` and `/api/ready` | App Platform health checks and external probes |
| HTTP metrics/traces, routing latency/outcomes, rate-limit denials | OTLP/HTTP when configured |
| Strava queue age, item states, attempts, duration and shared quota | OTLP/HTTP when configured |
| Hourly public-read smoke check | GitHub `Uptime` workflow when its repository variable is set |

The hourly workflow is a supplementary smoke check, not prompt outage alerting.
Browser error reporting, durable log forwarding and Go runtime/database-pool
metrics are not configured. Platform resource metrics and application telemetry
cover different things; check both.

### Connect Grafana Cloud

In your Grafana Cloud stack, open the OpenTelemetry connection setup and generate
a write token. Copy its OTLP endpoint and authentication header into App Platform
runtime settings:

```dotenv
OTEL_EXPORTER_OTLP_ENDPOINT=https://<your-otlp-gateway>/otlp
OTEL_EXPORTER_OTLP_HEADERS=<the generated authentication header>
OTEL_TRACE_SAMPLE_RATIO=0.1
```

Use the wizard's real values, not those placeholders. Keep the header encrypted.
Retki uses OTLP over HTTP/protobuf; a collector is not required for this initial
setup. The generic endpoint gets `/v1/traces` and `/v1/metrics` appended by the
SDK. Set the generic endpoint even if supplying signal-specific overrides:
Retki uses its presence to enable telemetry. The sample ratio applies to traces;
it does not reduce metric volume.

Redeploy, make a normal request or draw a route, and confirm service `retki-web`
with `deployment.environment.name=production` and the deployed version appears.
Health probes and the Strava OAuth callback are excluded from HTTP telemetry.
For Strava metric names and failure signals, see [the runbook](strava.md#operating-and-testing).

**Logs stay in App Platform.** These environment variables export metrics and
traces, not stdout logs. Set up and test a supported log destination separately
if you need searchable logs beyond the platform's retention. Do not assume a
Grafana log allowance means those logs are being shipped.

Grafana's Free plan has usage/retention limits. Keep the account on Free for the
initial deployment, watch ingestion and active-series usage, and review billing
before moving to a paid plan. This repository creates no Grafana account,
dashboards, alert rules or notification contacts automatically.

Sources: [Grafana Free plan](https://grafana.com/pricing/),
[OTLP connection setup](https://grafana.com/docs/grafana-cloud/send-data/otlp/send-data-otlp/),
[Datadog pricing](https://www.datadoghq.com/pricing/list/),
[App Platform logs](https://docs.digitalocean.com/products/app-platform/how-to/view-logs/),
[resource insights](https://docs.digitalocean.com/products/app-platform/how-to/view-insights/).

### Alerts to configure and test

Start with these thresholds and tune them after observing real traffic:

| Condition | Initial action |
| --- | --- |
| External `/api/ready` fails for two consecutive one-minute checks | Notify the operator; inspect database/Redis and app logs |
| Deployment or domain/TLS failure | Enable App Platform notifications |
| HTTP 5xx exceeds 5% for five minutes with at least 20 requests | Notify; inspect errors and correlated traces |
| Memory exceeds 80% for ten minutes or the app repeatedly restarts | Inspect resource insights and recent deployments |
| Strava queue does not advance for five minutes while eligible to run | Inspect leases, workers and listener/maintenance errors |
| Provider quota exhausted | Show normal wait/resume state; do not page for an expected quota wait |

Use an external HTTP check at least every minute for availability. Configure an
email contact and trigger a test notification; a graph without tested delivery
will not wake anyone up. Configure missing-data alerts so stopped telemetry does
not look healthy. Set billing/usage notifications in DigitalOcean, Supabase,
Mapbox, your Redis provider and any paid monitoring service.

## Releases and recovery

Run `make test-container` before a release (Go, Docker Compose and curl required).
It builds the production image, runs migrations against disposable PostgreSQL,
checks non-root startup, readiness and local frontend assets, then stops Redis to
verify readiness fails while liveness stays healthy. It restarts Redis and checks
recovery. Its containers and test data are removed on exit; your development
services and application credentials are not used. CI runs the same smoke test.

`go run ./cmd/checkrelease -url https://retki.ca -requests 4 -concurrency 1 -max-p95 2s`
is the bounded read-only gate for a deployed instance. It checks the builder and
its directly referenced local assets as well as dependency readiness and latency;
it does not fetch third-party resources or replace a browser drawing/save test.

Confirm CI and pre-deploy migrations pass. After release, test readiness,
sign-in, a route save and a public route. App Platform can redeploy an older app
revision, but migrations remain applied. Keep schema changes backward compatible.

Accounts, routes and durable jobs live in Supabase PostgreSQL. Redis rate-limit
state is disposable; recreating it resets limits. Do not disable rate limiting
to work around an outage. Confirm the database plan's backup schedule, retention
and restore procedure. Before risky changes, take a private export and test a
restore in an isolated database without sending real login emails.

Restore PostgreSQL, configure its replacement URL and Redis connection, deploy
a compatible revision, and verify the main flows before resuming traffic.
Keep recovery credentials and the Strava encryption key in a password manager.

## Sign-in email failures

The sign-in form keeps the email and return destination on a failed request.
With JavaScript enabled, errors appear inline without navigating to a provider
or platform error page; the send button shows progress and prevents duplicate
submits. Only a successful send opens code entry. Retry is explicit, and failures
still return their real HTTP status and consume their reserved email allowance.

For a failed `POST /login`, find the matching `request_id` in runtime logs.
`http request failed` is the summary. The preceding entry identifies the stage:
`check login rate limit`, `reserve login email budget`, or `request login code`.
Email-provider failures include `send login code: resend:` and the provider's
error text. A database failure while issuing a code has a different cause.

Check Resend's Logs and Domains views for rejected sends. After a nameserver
change, confirm the sending domain's Resend DNS records were copied to the new
authoritative zone. Incorrect keys, an unverified sending domain, exhausted
provider quota and provider outages require different fixes; repeated retries
do not repair configuration. Do not paste API keys or login codes into reports.

Resend sends follow request cancellation and a ten-second HTTP timeout. Failed
delivery invalidates its login code using a separate, bounded cleanup context,
including when the visitor disconnected. There are no automatic resends.

## Email budget exhaustion

`LOGIN_EMAIL_HOURLY_BUDGET` and `LOGIN_EMAIL_DAILY_BUDGET` cap login-email attempts
across all instances in UTC clock-hour/day windows (defaults 100/500). Rejections
record `retki.rate_limit.denials` with scope `login:budget` and show users a
retry time. Check actual email-provider usage before increasing a cap; failed
sends still consume their reservation. Never clear Redis merely to bypass the
budget: it also resets abuse limits. These caps do not replace provider billing
controls. Redis outages pause protected actions and should trigger readiness alerts.

## Remaining launch decisions

- Choose the Redis service and configure actual monitor/notification accounts.
- Verify proxy/client-IP handling and edge protection; finish the storage/consent
  review described in [the guide](scaling-and-cookies.md).
- Verify backup restore, real email delivery and real Strava OAuth/import recovery.
- Decide account deletion and provider-derived data retention/publication rules;
  deleting a route or disconnecting Strava does not erase the entire account.
- Confirm production provider usage rights and spending controls. User/IP limits
  and Strava's shared quota do not cap Mapbox charges; browser map requests go
  directly to Mapbox.
