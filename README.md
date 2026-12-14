# turbo-starter

A Turborepo monorepo that is a starting point for new web products: Next.js front end, Fastify API, shared Zod schemas, PostgreSQL and Redis for local development, tests and CI. A responsive todo app will be built on it as the worked example.

**Status: all 6 milestones built. Private until reviewed.** The design is in [`docs/01-design.md`](docs/01-design.md).

## Run it

Needs Node 22+, pnpm (via Corepack) and Docker.

```bash
corepack enable
pnpm install
cp .env.example .env
pnpm services:up      # Postgres and Redis
pnpm db:migrate       # create the tables
pnpm db:seed          # default user and example tasks
pnpm dev              # web on :3000, API on :4000
```

Check: `curl http://127.0.0.1:4000/health` and open http://localhost:3000.

## Checks

```bash
pnpm turbo run lint typecheck test build
pnpm format:check
pnpm services:up && pnpm e2e   # Playwright, uses your installed Chrome
```

## Layout

| Path                  | Purpose                                                                     |
| --------------------- | --------------------------------------------------------------------------- |
| `apps/web`            | Next.js app                                                                 |
| `apps/api`            | Fastify server, environment validated at start-up                           |
| `packages/db`         | Drizzle schema, SQL migrations, seed, client. Tests need `pnpm services:up` |
| `packages/shared`     | Zod schemas and types used by both                                          |
| `packages/config`     | TypeScript and ESLint presets                                               |
| `apps/worker`         | Background jobs (BullMQ): a daily job, heartbeat file, clean shutdown       |
| `packages/ui`         | Tokens, buttons, form fields, dialog, app shell, toasts. Router-free        |
| `packages/api-client` | `createApiClient`: one request helper, one `ApiError`, checked answers      |
| `packages/env`        | `loadEnv(schema, source)`: validated settings, error names the variable     |
| `packages/logger`     | `createLogger`: JSON logs with secrets redacted, pretty in a terminal       |
| `packages/redis`      | `createRedis`: capped retries, throttled error log, clean close             |
| `packages/queue`      | `defineQueue`, `createProducer`, `startWorker` on BullMQ                    |
| `docs/`               | Design and decision records                                                 |

Login is planned for v2.

## API (v1, no login)

| Method and path                                                              | Purpose                                           |
| ---------------------------------------------------------------------------- | ------------------------------------------------- |
| `GET /health`                                                                | Database and Redis status (503 if one is down)    |
| `GET /tasks?view=today\|upcoming\|all\|done&project=&tag=&q=&cursor=&limit=` | List, filter, search, page                        |
| `POST /tasks`, `GET/PATCH/DELETE /tasks/:id`                                 | Create, read, update (including `status`), delete |
| `GET/POST /projects`, `PATCH/DELETE /projects/:id`                           | Projects                                          |
| `GET/POST /tags`, `DELETE /tags/:id`                                         | Tags                                              |

Errors always look like `{ "error": { "code", "message", "fields?" } }`. v1 has no login, so do not expose it to the internet. See [`docs/adr/0002`](docs/adr/0002-offset-cursor-and-view-rules.md).

## Measured quality

Measured on 14 Dec 2026. These are real numbers with their limits, not claims.

| Check                                                           | Result                                                                                                                                                                             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit and API tests                                              | 9 (database) + 31 (API) + 2 (shared) + 5 (date helpers)                                                                                                                            |
| End-to-end tests (Playwright, real Chrome, production build)    | 20 flows on a phone-size and a desktop-size viewport: 65 passed, 5 skipped because they apply to one size only                                                                     |
| Accessibility (axe, WCAG 2.1 A and AA)                          | 0 violations on all 5 screens, the edit dialog, the undo toast and the phone menu, in light and dark themes. A control test plants a violation and confirms the checker catches it |
| Keyboard                                                        | Focus indicator on every tabbable control; the dialog keeps focus inside and returns it on close                                                                                   |
| Lighthouse 13.8 (mobile emulation, 3 runs, Today page, 8 tasks) | Performance 100, Accessibility 100, Best practices 100, SEO 100. First paint 0.75 s, no layout shift, blocking time 0 to 2 ms                                                      |

**Limits.** Lighthouse ran against localhost with simulated throttling, so a real phone on a real network will be slower. The performance score is for one page with eight tasks, not a large list. Automated accessibility tools find roughly a third to a half of real problems; nothing here replaces testing with a screen reader. It was tested in Chrome only, not on a real iPhone or Android device. Lighthouse found one miss on the first run (a missing favicon, logged as a console error); it was fixed and a test now fails on any console error or failed request.

## Components and font

Settings has a link to `/design`, a page that shows every component in `@starter/ui` and its states in both themes. It is covered by the same accessibility checks as the real screens. The font is Inter (variable, self-hosted through `next/font`, licence SIL OFL 1.1); change it in `apps/web/lib/font.ts`.

## Use it as a template

```bash
node scripts/new-project.mjs my-app     # a new project without the todo example
```

See [`docs/using-the-template.md`](docs/using-the-template.md) and [`docs/removing-the-example.md`](docs/removing-the-example.md). A CI job makes a fresh project on every push and runs every check inside it.
