# Hosting choice for the first launch

Reviewed 2026-10-29. No resources have been provisioned or paid for by this work.
The app needs one Go process, PostgreSQL, and Redis-compatible rate limits. HTML,
map assets, migrations and GPX storage already fit this architecture. No separate
frontend server, worker, event bus, Kubernetes or Terraform is required.

| Option | Planning baseline | What we operate |
| --- | --- | --- |
| Render Hobby + paid web/Postgres + free Key Value | About US$13.30/month before tax/overages: $7 web + $6 database compute + $0.30 storage | App, schema, recovery checks and provider usage; platform manages hosts/TLS/datastores |
| One Hetzner CX23 in Europe, if available | €5.49/month server, plus IPv4 if needed, backups/off-host storage and tax | OS patches, firewall, TLS/reverse proxy, app, PostgreSQL, Redis, upgrades and recovery |
| Render free web + free Postgres | $0 preview only | Web sleeps after 15 idle minutes; database expires after 30 days |

A single VPS has a lower infrastructure bill among these options. It also puts
app and database failures on the same host; hardware specifications do not prove
better real-world latency. The cheapest European instance may be farther from
initial Canadian users, and availability/prices differ by region. Verify the
order summary. This is not a claim that Hetzner is the cheapest provider globally.

Render is the prepared default because it is already configured and avoids a
second deployment system. If the monthly bill matters more than operational
convenience, choose the VPS before provisioning; prepare one production Compose
stack with internal-only databases, HTTPS, immutable application images and
verified off-host PostgreSQL backups. The existing development `compose.yaml`
is not that stack and must not be exposed publicly.

## Keep the launch bill small

- Start with one application instance and 1 GB database storage. No paid preview
  environment, worker or always-on routing-engine VM by default.
- Free Key Value holds disposable rate-limit counters, not sessions or user data.
  Losing it affects protected actions; it must not become a reason to bypass limits.
- BRouter is the configured routing/surface adapter. Confirm the selected endpoint
  permits production use and its capacity. A public development server has no
  capacity guarantee; operating a global routing engine would add real costs.
- Mapbox map loads and optional permanent geocoding, login email, domain, backups,
  bandwidth, build overages and any routing-provider charges are separate costs.
  Provider spend alerts are not a universal hard cap. Keep permanent geocoding,
  optional telemetry and feature-flag services off unless needed.
- Measure memory and request latency on the selected plan. Fix expensive queries
  and external calls before adding instances.

Use [the Render deployment guide](deploy-render.md) for the prepared path and
[the operations runbook](operations.md) for recovery and monitoring.

Sources: [Render pricing](https://render.com/pricing),
[Render billing model and reference estimate](https://render.com/articles/how-much-does-cloud-application-hosting-cost-for-small-businesses),
[Render free-tier limits](https://render.com/docs/free),
[Render recovery windows](https://render.com/docs/postgresql-backups),
[Hetzner published price adjustment](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/),
[Hetzner backup consistency](https://docs.hetzner.com/cloud/servers/backups-snapshots/faq/).
