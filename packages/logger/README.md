# @starter/logger

One pino setup for every service.

```ts
const logger = createLogger({ service: "api", level: env.LOG_LEVEL });
```

- JSON lines in production and tests; readable lines only in a development terminal.
- Every line carries `service` and an ISO time. Fastify adds the request id.
- Values under `password`, `token`, `secret`, `apiKey`, `authorization` and `cookie` (and the request's Authorization and Cookie headers) are replaced with `[redacted]`. Add more names in `REDACTED_KEYS`.
- Pass the logger to Fastify as `loggerInstance`; the worker uses it for job logs.
