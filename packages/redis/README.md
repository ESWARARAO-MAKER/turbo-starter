# @starter/redis

One way to make a Redis client.

```ts
const redis = createRedis(env.REDIS_URL, { name: "api", logger });
await closeRedis(redis); // on shutdown
```

- Reconnects with a growing delay, capped at 3 seconds.
- Connection errors are logged (at most once every 5 seconds) instead of crashing the process.
- The connection is named, so `CLIENT LIST` shows which service holds it.
- `closeRedis` finishes pending commands, then closes, and gives up after a timeout.
- BullMQ needs `maxRetriesPerRequest: null`; pass it in the config for queue connections (milestone 7b).
