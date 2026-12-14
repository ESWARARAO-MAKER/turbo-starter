# @starter/queue

Background jobs on BullMQ, using the Redis you already run.

```ts
const emailQueue = defineQueue("send-email", z.object({ to: z.email() }));

const producer = createProducer(emailQueue, connection);
await producer.add({ to: "a@example.com" }); // checked before it is stored

startWorker(
  emailQueue,
  connection,
  async (data, { logger }) => {
    /* do the work */
  },
  { logger },
);
```

- Get `connection` from `createQueueConnection`, not a normal client: workers wait on Redis and must not give up.
- Data is checked with Zod when a job is added and again when it runs. Bad data fails at once and is not retried.
- Defaults: 3 attempts with exponential back-off, finished jobs kept 1 day, failed jobs 7 days.
- `producer.schedule(id, { pattern, timezone }, data)` makes a repeating job; calling it again with the same id updates it.
- `worker.close(ms)` stops taking jobs, waits for running ones, then closes. A job still running at the timeout is left for BullMQ to re-run.
- Use a Redis dashboard such as `bull-board` locally if you want to see queues. It is not a dependency.
