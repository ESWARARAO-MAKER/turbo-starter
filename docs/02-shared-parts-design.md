# Shared parts: design addendum

Status: **approved 14 Dec 2026. Building.** This extends [01-design.md](01-design.md). Nothing here changes what is already built; it moves repeated setup into packages so every new project starts with it.

## 1. Requirements

**Goal.** A new project made from the template should already have the common pieces of a real product: more UI components, a background-job queue, a configured logger, Redis and Postgres clients with sensible settings, and validated configuration.

**Rule carried over from 01-design.md:** no abstraction without a real use. Every new package ships with one working use inside the template, and a test.

### In scope

| Area    | Item                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------ |
| UI      | Layout parts (app shell, header, sidebar, bottom bar) taking props                                     |
| UI      | `Field`, `Textarea`, `Select` (native), `Dialog`, `Card`, `Badge`, `Spinner`, `Skeleton`, `EmptyState` |
| UI      | One self-hosted font through a design token                                                            |
| UI      | A `/design` page showing every component in both themes                                                |
| Backend | `packages/logger`: pino setup shared by API and worker                                                 |
| Backend | `packages/redis`: one client factory                                                                   |
| Backend | `packages/queue` + `apps/worker`: BullMQ with one real job                                             |
| Backend | Postgres client settings: pool, timeouts, optional SSL, clean shutdown                                 |
| Backend | `packages/env`: Zod-validated environment loading shared by API and worker                             |

### Out of scope (and why)

- Hand-written dropdown menus, comboboxes, tabs, tables, date pickers: add Radix primitives when a screen needs one.
- RabbitMQ: see decision D2.
- OpenTelemetry and metrics: they matter once something is deployed.
- Email, file uploads, authentication: they arrive with v2.
- Storybook: replaced by the `/design` page (D4).

## 2. High-level design

### 2.1 Decisions

| #   | Decision                                                                    | Alternatives                          | Why                                                                                                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Native `<select>`, `<dialog>`; Radix only when a screen needs a custom menu | Radix or shadcn for everything        | Native controls work on every phone and keyboard for free. Custom menus are where accessibility bugs live, so use a tested library for those, but only on demand                                                                                              |
| D2  | **BullMQ** on the existing Redis                                            | RabbitMQ, pg-boss (queue in Postgres) | Redis is already running. BullMQ gives retries, delays, repeating jobs and a dashboard. RabbitMQ pays off with several services or languages exchanging messages, which this template does not have. pg-boss is a fair alternative if Redis were ever dropped |
| D3  | **pino** (Fastify's own logger), one shared configuration                   | winston, console                      | Already used by Fastify. Fast, JSON output, redaction built in                                                                                                                                                                                                |
| D4  | A `/design` page instead of Storybook                                       | Storybook                             | One developer, a handful of components. The page is tested by the existing axe checks in both themes, with no extra tooling                                                                                                                                   |
| D5  | `next/font` with one self-hosted font                                       | Google Fonts link, system fonts only  | No request to a third party, no layout shift. The font is a token, so a project changes it in one place                                                                                                                                                       |
| D6  | One package per concern (`logger`, `redis`, `queue`, `env`)                 | One big `packages/server`             | Each stays small and has its own half-page README. A project can delete one without touching the rest                                                                                                                                                         |

### 2.2 Layout after this work

```
apps/
  web/        uses @starter/ui layout parts
  api/        uses logger, redis, env
  worker/     NEW: runs BullMQ jobs, uses logger, redis, env, queue
  e2e/
packages/
  ui/         + layout, forms, display components, font token
  logger/     NEW
  redis/      NEW
  queue/      NEW
  env/        NEW
  db/         + pool and shutdown settings
  shared/ config/
```

### 2.3 How the pieces connect

- The API and the worker both read configuration through `@starter/env`, write logs through `@starter/logger`, and get Redis from `@starter/redis`.
- The API adds jobs through `@starter/queue`. The worker runs them.
- The worker never listens on a port. It has a small health file or check so Docker and CI can tell it is alive.

## 3. Low-level design

### 3.1 `packages/env`

```ts
loadEnv(schema: z.ZodObject, source = process.env): z.infer<typeof schema>
```

Parses once at start-up. On failure it prints every bad variable by name (never the values of secrets) and exits with code 1. The API's current `env.ts` becomes a schema that uses it. Shared field helpers: `port`, `url`, `timezone`, `logLevel`.

### 3.2 `packages/logger`

```ts
createLogger({ service: "api", level?, pretty? }): pino.Logger
```

- Level from `LOG_LEVEL` (default `info`; `silent` in tests).
- Pretty output only when `NODE_ENV` is neither `production` nor `test` and stdout is a terminal; JSON otherwise. (Changed from "only when `development`" because the dev script does not set `NODE_ENV`.)
- Redacts `authorization`, `cookie`, `password`, `token`, `*.secret` and `req.headers.authorization`.
- Adds `service` to every line. The request id from Fastify stays on every request line.
- The API passes it to Fastify as `loggerInstance`; the worker uses it for job logs with the job id attached.

### 3.3 `packages/redis`

```ts
createRedis(url, { name, logger }): Redis
closeRedis(redis): Promise<void>
```

Sets `maxRetriesPerRequest`, a bounded retry strategy, a connection name (so `CLIENT LIST` shows who is who), error logging instead of unhandled events, and a graceful `quit`. BullMQ needs `maxRetriesPerRequest: null` on its own connections; the queue package makes that connection separately and says why in a comment.

### 3.3b Postgres client (in `packages/db`)

`createDb(url, options?)` gains: `max` (pool size, default 10), `statement_timeout` (default 15 s), `idle_timeout`, `ssl` (from `DATABASE_SSL=require`), and an `application_name`. `close()` already exists; the API and worker call it on `SIGTERM`.

### 3.4 `packages/queue` and `apps/worker`

```ts
defineQueue<Name, Payload>(name, payloadSchema)   // typed queue + schema in one place
enqueue(queue, payload, options?)                 // validates the payload before it is stored
startWorker(queue, handler, { concurrency })      // validates again, logs start, finish, failure
```

- Payloads are Zod schemas, so a bad job is rejected when added, and again when run.
- Defaults: 3 attempts, exponential back-off, completed jobs kept 1 day, failed jobs kept 7 days.
- Graceful shutdown: on `SIGTERM` the worker stops taking jobs and waits (up to 30 s) for running ones.
- **The one real use:** a repeating job `due-today-digest` that, once a day at a configured hour, counts open tasks due today for the user and logs the result. It stands in for the email reminder planned in v2, and it is small enough to test completely.
- Dashboard: the template documents running `bull-board` locally; it is not added as a dependency.

### 3.5 UI components (`packages/ui`)

| Component                                    | Notes                                                                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `AppShell`, `SideNav`, `BottomNav`, `Header` | Take `appName`, `items: {href,label,icon}[]` and a `renderLink` prop so they do not depend on Next.js. The web app passes `next/link` |
| `Field`                                      | Label, hint, error text and the right `aria-describedby` and `aria-invalid`; wraps any input                                          |
| `Textarea`, `Select`                         | Same look as `TextInput`, native elements                                                                                             |
| `Dialog`                                     | Native `<dialog>`, focus returns to the opener, Escape closes, closes on backdrop click                                               |
| `Card`, `Badge`                              | Token colours only; badge variants: neutral, success, warning, danger                                                                 |
| `Spinner`, `Skeleton`                        | Respect `prefers-reduced-motion`                                                                                                      |
| `EmptyState`                                 | Icon, title, optional action                                                                                                          |

Rules for every component: tokens only (no raw colours), minimum 44 px touch target for controls, visible focus, works in both themes, listed on `/design`.

Font: `next/font/local` loads one variable font file from `apps/web/app/fonts`, exposed as the `--font-sans` token that `theme.css` already references. A licence note for the chosen font goes in the README (Inter is under the SIL Open Font License).

### 3.7 Reusable API client (proposed, awaiting approval)

Today `apps/web/lib/api.ts` holds the request helper, the error class and the list of calls together. Proposal: split it into a generic part and a per-project part.

- `packages/api-client`: `createApiClient({ baseUrl })` returning `request(method, path, schema, body?)`, the `ApiError` class (status, code, message, field errors) and the network-error handling. No knowledge of tasks or any other feature. It uses the shared error schema, so the web app and the API agree on the error shape.
- `apps/web/lib/api.ts` keeps only the feature calls (`listTasks`, `createTask`, ...), each one line, built on `request`.
- Query helpers (key factories, optimistic-update helpers) stay in the web app until a second app needs them.
- Tests: unit tests with a fake `fetch` for success, a 204, an API error body, a non-JSON error, a network failure, and a response that fails schema validation.
- Estimate: 1–2 hours, as part of milestone 8a.

### 3.6 `/design` page

Route `apps/web/app/design`, linked from Settings, not from the main navigation. It shows every component and state (default, focus, disabled, error, loading) with a theme switch. The `new-project` script removes it only if the project removes the components, so it stays by default.

## 4. Tests

| Part     | Test                                                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `env`    | unit: good config, each failure type, secrets never printed                                                                                                                     |
| `logger` | unit: redaction removes secrets, level from env, `service` field present                                                                                                        |
| `redis`  | real Redis: connects, reports errors without crashing, closes cleanly                                                                                                           |
| `queue`  | real Redis: job runs, bad payload rejected on add, retry after failure, repeat job scheduled                                                                                    |
| `worker` | real Redis and Postgres: the digest job reads tasks due today and logs the right count; `SIGTERM` waits for a running job                                                       |
| `db`     | unit: statement timeout applies (a `pg_sleep` longer than the limit fails)                                                                                                      |
| UI       | the `/design` page passes axe in light and dark at 360 and 1280 px; a Playwright test opens a `Dialog` and checks focus return; `Field` error wiring is checked by role queries |
| Template | the existing "Template check" job makes a project, which now includes the worker, and runs everything                                                                           |

## 5. Milestones

| #   | Milestone                                                                                   | Done when                                                                         | Estimate |
| --- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | -------- |
| 7a  | `env`, `logger`, `redis` packages; API moved onto them; Postgres settings                   | API tests pass unchanged; logs show redaction                                     | 3 h      |
| 7b  | `queue` package and `apps/worker` with the digest job                                       | Worker tests pass against real Redis and Postgres; Docker Compose runs the worker | 4–5 h    |
| 8a  | Layout parts moved into `ui`; form and display components                                   | Web app looks and behaves the same; browser tests still pass                      | 3–4 h    |
| 8b  | Font token and `/design` page with axe checks                                               | New axe and focus tests pass                                                      | 1–2 h    |
| 9   | Skeleton, `new-project` script, docs and ADRs updated; fresh project still builds and tests | "Template check" green with the worker included                                   | 1–2 h    |

**About 12–16 hours.** 7a and 7b can ship without 8. If time runs short, cut in this order: `Skeleton`, `Badge`, font token, `/design` page. Keep the worker: it is the part that shows queues, retries and shutdown handling.

## 6. Risks

| Risk                                                   | Handling                                                                                                                               |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| The template grows into a framework nobody can explain | Every package gets a half-page README and one real use; a package with no second use stays small                                       |
| The worker adds a process to run and test              | One Compose service, one CI step, and `pnpm dev` starts it with the others                                                             |
| BullMQ needs special Redis connection settings         | Handled once in `packages/queue`, with a comment and a test                                                                            |
| Moving layout parts to `ui` breaks the web app         | Move in one commit with the browser tests as the safety net                                                                            |
| Newest versions clash again                            | Check versions older than three days before adding; record pins in an ADR                                                              |
| Time spent here competes with other work               | The milestones are independent and each one ends in a working, committed state, so stopping after any of them leaves nothing half-done |

## Approval checklist

- [x] BullMQ rather than RabbitMQ (D2)
- [x] Native select and dialog, Radix only on demand (D1)
- [x] `/design` page instead of Storybook (D4)
- [x] Worker with the `due-today-digest` job as the real use (3.4)
- [x] Package split in 2.2 and the milestones in section 5
- [x] Scope-cut order if hours run short
