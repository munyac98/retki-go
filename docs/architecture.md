# Rewrite boundary

This service replaces the application layer without copying every historical
feature or migration. The existing application remains deployable until the Go
service reaches parity for the approved scope.

## Keep

- cycling discovery with map and calendar views
- group rides, cycling places, ride pages, and upcoming dates
- user-owned rides and additional ride managers
- route library and interactive route builder
- simple user feedback
- feature flags, health checks, and observability
- passwordless email sign-in with revocable sessions

## Remove

- removal reports
- organizer review and access-request workflows
- feedback statuses that imitate an issue tracker
- site-wide visual customization other than administrator-controlled map defaults
- dead experiments and compatibility code without required production data

## Defer

- passkeys
- audit logs and administrative activity history
- Instagram story generation
- AI discovery and route assistance
- external place providers and along-route discovery
- direct synchronization with cycling computers

## Technology

| Concern | Choice |
| --- | --- |
| HTTP | `net/http` with `go-chi/chi` |
| HTML | `templ` |
| Progressive actions | HTML forms first, HTMX when it improves a flow |
| PostgreSQL | `pgx` and `sqlc` |
| Migrations | `goose` SQL migrations |
| Authentication | short-lived email codes |
| Sessions | opaque rotating cookies backed by hashed database sessions |
| Rate limiting | Redis with `go-redis` and `redis_rate` |
| Feature flags | LaunchDarkly Go server SDK |
| Observability | OpenTelemetry and structured `slog`, exported to Grafana Cloud |
| Browser smoke tests | Playwright |

Libraries stay behind application boundaries. Domain rules remain ordinary Go
so authorization, scheduling, and publication logic can be tested without a
database, HTTP server, or vendor SDK.

The rewrite uses fresh baseline migrations. A one-time importer will transform
retained production data; historical Prisma migrations will not be copied.
