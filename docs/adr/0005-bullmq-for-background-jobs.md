# ADR 0005: BullMQ for background jobs

Date: 14 Dec 2026. Status: accepted.

**Choice.** Background jobs run on BullMQ, using the Redis the template already has, in a separate `apps/worker` process.

**Why not the alternatives.**

- _RabbitMQ:_ a second server to run, for routing between many services or languages. This template has one codebase and one language.
- _pg-boss (queue in Postgres):_ a fair choice that needs no Redis. Redis is already here for rate limiting, so BullMQ adds no new server.
- _Doing the work inside the API process:_ a slow job would hold up requests, a crash would lose it, and nothing would retry.

**What the template adds on top.** `@starter/queue` wraps BullMQ so that job data is checked with Zod when added and when run, bad data is never retried, retries and clean-up have sensible defaults, schedules are one call, and shutdown waits for running jobs.

**Things to know.**

- Workers need a Redis connection with `maxRetriesPerRequest: null`; `createQueueConnection` does it.
- A job still running when the worker is cut off is run again later by BullMQ, so jobs must be safe to run twice.
- `msgpackr-extract`, an optional native speed-up that BullMQ's serialiser can use, is switched off in `pnpm-workspace.yaml`. It falls back to plain JavaScript, and running fewer install scripts is the safer default. Turn it on if a measurement ever shows the need.
- The worker is not a Docker Compose service. In development every app runs on the host through `pnpm dev`; Compose holds only Postgres and Redis. (The addendum first said Compose would run the worker; that was changed to match how the API and web app already run.)
