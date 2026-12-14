---
name: add-queue-job
description: Use when adding a background or scheduled job to the worker.
---

# Add a queue job

1. **Search first.** Read `apps/worker/src/jobs` and `packages/queue/README.md`. Extend an existing job if it is the same work.
2. **Queue.** `defineQueue(name, zodSchema)` describes the job's data. The data is checked when added and again when run.
3. **Job.** A file in `apps/worker/src/jobs` using `defineJob({ queue, handler, schedule? })`. Register it in `apps/worker/src/jobs/index.ts`.
4. **Safe to run twice.** A job can run again after a crash or a stalled worker. Make the handler idempotent.
5. **Failures.** Throw to retry (3 attempts, growing delay). Throw `UnrecoverableError` for bad data that retrying cannot fix. Never log secrets.
6. **Test** against a real queue and real Redis. Use your own Redis database number (the API tests empty database 0; used so far: 1 e2e, 2 queue, 3 and 4 worker).
7. Run the `before-you-finish` skill.
