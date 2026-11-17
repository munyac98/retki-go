# Scaling, spam and cookies

This explains the current code and the launch work still needed. It is a reading
guide, not a claim that the hosting accounts or production safeguards are configured.

## What happens when someone uses Retki?

The browser draws the map and runs the editor. Go handles sign-in, saves, public
route pages and requests to routing/weather/place services. Supabase holds our
PostgreSQL database. Redis holds temporary request counters. Strava jobs also run
inside Go, with their progress stored in PostgreSQL.

```mermaid
flowchart LR
    Browser --> Edge[DigitalOcean edge protection]
    Edge --> Go[Retki Go app]
    Go --> DB[Supabase: accounts, routes, jobs]
    Go --> Redis[Redis: shared request limits]
    Go --> Providers[Routing, weather, places, email, Strava]
    Browser --> Mapbox[Mapbox: maps and browser search]
```

A fast Go server does not make its database or external services unlimited.
An expensive provider request can cost money even if our own server is idle.

## Three different protections

**A rate limit controls how often one caller can do something.** For example,
a save limit allows normal edits but slows a script repeatedly saving documents.
Limits identify signed-in users by account, and anonymous visitors by IP address.
Guest route creation has a separate 10/hour refill rate and burst of 3; clearing
the guest cookie does not reset this IP limit. Updates and publication use the
existing save limits.
People sharing a network can share an anonymous limit; a distributed attacker
can have many IPs. This is useful protection, not proof a caller is human.

**A concurrency limit controls how many operations run at the same time.**
Our routing engine permits four active operations per Go instance. Further
requests receive an unavailable response instead of building an unlimited queue.
A rate limit and a concurrency limit solve different problems.

**An application budget protects a shared allowance.** Login email attempts have
one counter for all users and all Go instances: 100 per UTC clock hour and 500
per UTC calendar day by default. Whichever allowance runs out first pauses sends
until the relevant reset. Change these with `LOGIN_EMAIL_HOURLY_BUDGET` and
`LOGIN_EMAIL_DAILY_BUDGET`; both must be positive.

The email reservation happens before issuing/sending a code. Invalid addresses
and requests rejected by the per-client limit do not consume it. Delivery failures
retain their reservation: an email provider might accept a message before a
network failure prevents us receiving its response. We prefer a conservative
count to accidentally sending too much.

These are fixed UTC windows, not rolling-hour/day quotas. An attacker can exhaust
them and temporarily prevent legitimate sign-ins. Resetting/losing Redis also
resets its counters. Provider spending controls and alerts remain necessary;
this is a send-attempt cap inside Retki, not a guarantee about an entire bill.

## Limits currently enforced

Rates below refill over time; bursts permit short periods of faster activity.
They are not strict fixed-window totals. Email application budgets are the
separate fixed-window exception described above.

| Action | Sustained rate | Burst | Identity |
| --- | --- | --- | --- |
| Request sign-in email | 10/hour per IP; 5/hour per email | 10; 5 | Both checks must pass |
| Verify sign-in code | 20/15 minutes per IP and email | 20 | Both checks must pass |
| Routing | 90/minute | 30 | User or anonymous IP |
| Surface checks | 6/minute | 2 | User or anonymous IP |
| Find stops | 20/minute | 8 | User or anonymous IP |
| Weather | 20/minute | 8 | User or anonymous IP, separate counter |
| Save/create a route | 30/minute | 10 | Signed-in user |
| Public route page | 60/minute | 30 | User or anonymous IP |
| GPX download, public or owned | 12/minute | 4 | User or anonymous IP |

The new route limits run before loading full geometry or projecting a submitted
route document. Requests over a rate limit receive HTTP 429 with `Retry-After`.
The shared email cap returns a temporary-unavailability message with its reset
wait. A Redis failure prevents protected operations rather than making them
unlimited. Drawing/editing already loaded geometry in the browser can continue;
server actions still require working services.

Code: [request policies](../internal/web/rate_limit.go),
[Redis counters](../internal/ratelimit/service.go),
[atomic email budgets](../internal/ratelimit/budget.go),
[routing concurrency](../internal/routes/concurrency.go).

## What scaling means here

Adding a Go instance gives us more HTTP/CPU capacity. Sessions are stored in
PostgreSQL, so users do not need to stay on the same instance. Redis request
limits remain shared. Strava worker leases and provider quotas also remain
shared, rather than doubling the Strava allowance when we add a server.

Some limits are deliberately per process: four routing operations, two surface
operations, database pools, caches and browser progress-stream connections.
More instances therefore increase total database connections and some provider
traffic. With our suggested database settings, each Strava-enabled instance can
use three pooled connections plus one dedicated listener. Allow extra headroom
for deployment overlap and the migration job.

We have not established a supported user count with a production load test.
Start with one instance, observe memory, latency, errors, connection use and
provider usage, then test representative traffic before increasing capacity.
Automatic scaling can increase spending during abuse; set a maximum if enabled.

## What is still launch work?

- Verify real visitor-IP identification through the deployed proxy. By default
  Retki uses its connection's peer address. Behind a proxy this may group visitors
  together. `TRUST_PROXY_HEADERS=true` trusts `CF-Connecting-IP`, so only enable
  it once the edge's treatment of that header and every origin access path are
  verified. A valid-looking IP string is not proof a header is trustworthy.
- Configure DigitalOcean's edge threat protection and test it against normal
  sign-in, APIs and Strava progress streams. Keep edge caching off for SSE.
- A bot challenge is not integrated. It can help protect sign-in when abuse is
  detected, but needs server-side verification, provider credentials and an
  accessible failure/retry experience. A checkbox alone is not protection.
- Decide a route/storage allowance per account. Rate limiting slows writes but
  does not cap the total data someone can accumulate over weeks.
- Configure alerts and provider spending controls, and run a bounded load test.
  See [operations](operations.md). No app limiter caps direct browser Mapbox use.

DigitalOcean provides baseline DDoS protection and optional enhanced checks; it
is not a guarantee that all malicious traffic or billable usage will be blocked.
Source: [App Platform edge settings](https://docs.digitalocean.com/products/app-platform/how-to/configure-edge-settings/).

## Are we using cookies?

Yes. A cookie is a small value the browser saves and automatically sends back
to the relevant site. Our login cookie is a random credential, not the user's
email or Strava token. The server hashes it to look up the session in PostgreSQL.

| Cookie | Purpose | Current lifetime |
| --- | --- | --- |
| `retki_guest` | Own saved guest routes without an account; only its SHA-256 hash is stored on routes | One year; cleared after guest routes transfer into an account on sign-in |
| `retki_session` | Keep the user signed in | 30 days by default (`SESSION_TTL`); logout revokes it and clears the cookie |
| `retki_strava_state` | Tie the Strava callback to the connection started in this browser | 10 minutes; cleared on callback |
| `retki_feedback` | Carry a confirmation code across a redirect, such as a successful deletion | Up to 2 minutes; cleared when read |

These cookies are HttpOnly (browser JavaScript cannot read them) and SameSite=Lax
(to limit some cross-site request risks). Production must set `SECURE_COOKIES=true`
so the browser only sends them over HTTPS. These flags do not make a stolen
session harmless and do not decide whether consent is needed.

Cookie code: [sign-in/logout](../internal/web/auth.go),
[Strava state](../internal/web/strava.go), [confirmations](../internal/web/feedback.go).

We also use browser **localStorage** for route drafts, speed/preferences and
cross-tab refresh signals, and **sessionStorage** for route-library navigation.
Optional **Music & camera** loads the YouTube player only after **Load clip**.
It uses the `youtube-nocookie.com` embed host, with YouTube's player scripts.
The player connects to YouTube and may use its own storage once loaded/played;
removing the music destroys the player. Creators save presentation settings and
custom marker images on routes; public viewers see those settings without an
editor. The public soundtrack connects to YouTube only after **Play with music**.

Unlike cookies, these values are not automatically attached to HTTP requests.
A route draft is still sent to Retki when the user saves it. Browser storage
remains relevant to privacy/consent rules; changing its technical name does not
create an exemption.

Mapbox GL JS 3.27.0 also documents localStorage keys beginning `mapbox.eventData`
for telemetry identifiers and event metadata. Its storage documentation says
these are not used for advertising or individual profiling. That statement
alone does not establish a consent exemption in every jurisdiction.
Source: [the pinned Mapbox SDK storage documentation](https://github.com/mapbox/mapbox-gl-js/blob/v3.27.0/STORAGE.md).

## Do we need an “Accept cookies” banner?

Not simply because a cookie exists. EU/UK rules distinguish storage needed for
a service someone requested from storage used for additional purposes.
Authentication/security storage can qualify for an exception to prior consent.
A persistent 30-day login, remembered preferences, short-lived confirmation
storage and third-party telemetry still need their actual purposes and durations
assessed; we should not label every value “essential” by default.

Sources: [CNIL on consent and necessary storage](https://cnil.fr/en/sheet-ndeg15-take-account-legal-basis-technical-implementation),
[ICO on consent in practice](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-we-manage-consent-in-practice/).

The code inventory above is not yet a completed consent/privacy implementation.
Before launch, review actual browser storage/network behavior with Mapbox and the
hosting edge enabled, classify each purpose, and publish accurate privacy/storage
information. If any storage requires consent, prevent that activity until the
user opts in, provide a real refusal/withdrawal option, and keep necessary
sign-in security working. An informational banner that loads everything first
would not solve that requirement.

There is no ad SDK or browser analytics/replay integration in Retki's current
code. Our Grafana integration exports telemetry from the server; it does not
install a browser tracking cookie. Adding browser analytics later would require
another review. Necessary-cookie exceptions also do not remove obligations for
account, location and other personal data.
