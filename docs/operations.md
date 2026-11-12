# Operations

For configuration and the first release, use [deployment](deploy.md).
Retki runs on DigitalOcean App Platform with external PostgreSQL and Redis.
These instructions describe what to configure and check; they do not certify
that a live environment has been provisioned or that backups are running.

## Releases

GitHub CI verifies secrets, reachable vulnerabilities, formatting, generated
assets, tests, migrations and the production image build. App Platform builds
and deploys the selected Git revision. There is no SSH release agent or separate
image-publication workflow in this repository.

Before deploying, confirm CI passes and the pre-deploy migration job succeeds.
After deploying, check `/api/ready`, sign-in, a route save and a published `/r/{slug}` page.
Use App Platform logs and metrics to inspect failures and memory use.
A previous app deployment can be redeployed through App Platform; restoring an
older binary does not undo schema or data changes.

## Monitoring

Set the GitHub repository variable `PUBLIC_BASE_URL` to the public HTTPS origin
to enable the hourly `Uptime` workflow. It checks health, database/Redis readiness
and a small number of public reads. It neither authenticates nor writes data.
GitHub's scheduled workflow is a basic check, not an availability guarantee.
Configure deployment-failure notifications and billing alerts in your providers.

## Backups and recovery

Accounts and routes live in PostgreSQL. Redis contains disposable rate
limits; recreating it resets those limits. Do not disable rate limiting to work
around a Redis outage.

Confirm the PostgreSQL provider's actual backup schedule, retention and restore
procedure. Keep a separate private export before risky database changes and
periodically restore a copy into an isolated database. Verify expected record
counts, sign-in and a saved route without sending real login emails. These
backup and restore tasks are not automated by this repository.

Keep provider recovery access and database credentials in a password manager.
For a recovery, restore PostgreSQL, configure the restored database and Redis
connections in App Platform, deploy a compatible revision, then check readiness
and the key user flows before directing users to it.

## Security and running costs

Keep credentials in encrypted runtime environment variables. The public Mapbox
token is visible in the browser; restrict its allowed origins. Development auth
bypass must remain disabled and cookies must require HTTPS.

Choose database and cache regions close to the app. Start with a small database
connection pool and inspect actual memory and latency before increasing capacity.
Verify that the routing endpoint permits your usage and has adequate capacity;
Retki does not host a global routing dataset. Monitor free-tier storage, command
limits, inactivity policies and any provider charges separately from app compute.
