# Worker

Runs background jobs. It has no web server.

```bash
pnpm dev                                   # starts the worker with the API and web app
pnpm --filter @starter/worker health       # exit code 0 if the worker is alive (after a build)
```

## Add a job

1. Make a file in `src/jobs/` with `defineJob({ queue, handler, schedule? })`. See `due-today-digest.ts` (or `daily-summary.ts` in a project made without the example).
2. Add it to the list in `src/jobs/index.ts`.
3. Add a test that runs it through a real queue, as the existing job's test does.
4. To add jobs from the API, create a producer with `createProducer(queue, connection)` and call `add`.

## How it behaves

- Reads its settings through `@starter/env`; a bad setting stops it at start with a message naming the variable.
- Logs through `@starter/logger` with `service: "worker"` and the queue name and job id on every job line.
- Writes a heartbeat file every 10 seconds; the file is removed on a clean stop.
- On `SIGTERM` it stops taking jobs, waits up to 30 seconds for running ones, closes Redis and the database, and exits 0.
- Failed jobs retry 3 times with growing delay. If the worker is killed mid-job, BullMQ re-runs that job once it notices it stalled, so write jobs so that running them twice is safe.
