# @starter/env

Reads and checks environment variables once, at start-up.

```ts
const schema = z.object({ API_PORT: fields.port(4000), WEB_ORIGIN: fields.url() });
const env = loadEnv(schema); // throws one error naming every bad variable
```

- The error names each bad variable and says what is wrong. It never prints a value, so a mistyped secret does not reach a log.
- `fields` has `port`, `logLevel`, `timezone`, `flag` and `url`, so every service reads them the same way.
- Used by the API now and by the worker in milestone 7b.
