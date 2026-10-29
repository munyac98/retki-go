# Hosting choice for the first launch

OVHcloud VPS is the selected path, reviewed 2026-10-29. No resources have been
purchased or provisioned. Use [the deployment guide](deploy-ovh.md); it prepares
Ubuntu, Docker Compose, HTTPS, encrypted off-server backups and GitHub CI/CD.
Terraform is left out for now. Route 53 continues to host the domain's DNS.

The Canadian VPS page advertises VPS-1 from $6.20/month with 2 vCores, 4 GB RAM
and 40 GB NVMe. Confirm region stock, currency, commitment, renewal rate, backup
inclusion and tax at checkout; this is not a guaranteed order quote.
See [OVH's Canadian plans](https://www.ovhcloud.com/en-ca/vps/).

One VPS runs the Go app, PostgreSQL and Redis. Caddy handles HTTPS; no separate
frontend process, worker, event bus or paid managed database is necessary for
the initial launch. The tradeoff is shared-host failure and responsibility for
OS patches, reboots, database recovery, capacity and monitoring. Neither an
included VPS snapshot nor local Docker volumes replace an off-server backup.

Additional costs include the domain/Route 53 zone, backup object storage,
Mapbox, login email and any production routing service. Confirm endpoint terms
and capacity for BRouter routing and gravel matching before launch. Do not add
a global routing-engine VM by default. Optional telemetry, permanent geocoding
and 3D preview stay off initially. Set provider spend alerts and measure hosted
latency/memory before buying more capacity.

[Render](deploy-render.md) remains a documented alternative if operational
responsibility becomes too expensive in time. Its Blueprint is not the selected
production deployment; do not enable two independent deployment systems.
