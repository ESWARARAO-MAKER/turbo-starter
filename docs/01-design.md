# turbo-starter: requirements and design

Status: **approved and built (14 Dec 2026).** All six milestones are done; see the README for the measured results. Drizzle is the ORM.
Decisions made at the start: **Postgres, Fastify, Next.js, auth in v2, name `turbo-starter`.**

---

## Part 1: Requirements

### 1.1 Goal

A Turborepo monorepo that is **both** a working, fully responsive todo application **and** a reusable starting point: clone it, remove the example feature, and start a new product with the front end, back end, database, Redis, tests and CI already wired the way a professional team would.

The todo app is the proof that the template works. It is not sold as a product.

### 1.2 Who it is for

| User                                                 | Need                                                           |
| ---------------------------------------------------- | -------------------------------------------------------------- |
| The author (a developer who starts new web products) | Start any new web product in minutes without redoing setup     |
| A client project                                     | A clean, conventional codebase another developer can take over |
| A reviewer (recruiter, hiring engineer)              | Evidence of structure, testing, CI and documented decisions    |

### 1.3 Non-goals

- No premature support for frameworks that don't exist yet. One stack, done well. A second template is made only when a real project needs one
- No teams, real-time collaboration, billing or admin panel
- No public hosting in v1 (there is no authentication yet, see section 3.2)
- No mobile native app

### 1.4 Success criteria (v1 is done when all are true)

1. `git clone`, `pnpm install`, `docker compose up -d`, `pnpm dev` gives a running app in under 10 minutes on a clean machine, following only the README
2. The todo app does everything in section 1.5, and works at 360, 768 and 1280 px widths
3. CI runs lint, type-check, unit tests, API tests and build on every push, and is green
4. A short end-to-end test covers the main flow (create, complete, filter, delete)
5. Deleting the example feature (documented list of files) leaves a project that still builds and passes tests
6. Every major decision has a one-page record (ADR) with what was rejected and why
7. Measured, not claimed: accessibility and performance scores from a real audit are reported in the README, including any misses

### 1.5 Scope of the todo app

**v1 (single user, no login)**

- Tasks: title, notes, due date, priority (low, normal, high), status (open, done), created/updated times
- Projects (a task belongs to one project or none) and tags (many per task)
- Views: **Today**, **Upcoming**, **All**, **Done**, by project, by tag
- Quick add (one input, Enter to save), edit in place, complete with one tap, delete with undo
- Search by title and notes
- Keyboard shortcuts on desktop (add, complete, search, navigate)
- Fully responsive, mobile-first, dark and light themes
- Accessible: keyboard operable, visible focus, screen-reader labels, contrast of at least 4.5:1, respects reduced motion

**v2**: email-and-password login and per-user data; recurring tasks; reminders by email (uses the Redis queue); sharing; import and export.

**Later, only if a real need appears**: offline mode (PWA), collaboration, calendar sync.

---

## Part 2: High-level design

### 2.1 Decisions

| Area                    | Choice                                                           | Rejected                 | Why                                                                                                    |
| ----------------------- | ---------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------ |
| Monorepo                | **pnpm workspaces + Turborepo**                                  | npm/yarn workspaces, Nx  | Fast installs, remote-cacheable builds, the common pairing                                             |
| Language                | **TypeScript, strict** everywhere                                | JavaScript               | One language across front end, back end, schemas and config                                            |
| Web                     | **Next.js (App Router) + React**                                 | Vite SPA                 | Server rendering, routing and the strongest hiring signal. Client components for the interactive parts |
| API                     | **Fastify** with Zod validation                                  | Express, NestJS          | Fast, schema-first, small. NestJS adds a framework to learn before the product                         |
| Database                | **PostgreSQL**                                                   | MongoDB                  | Relational data, same database as the research agent, industry default                                 |
| ORM and migrations      | **Drizzle ORM + drizzle-kit** (chosen)                           | Prisma                   | SQL-like, typed, light, migrations are plain SQL files you can read. Prisma is a fair alternative      |
| Validation and types    | **Zod** schemas in a shared package                              | Duplicated types         | One source of truth for web and API                                                                    |
| Styling                 | **Tailwind CSS** with a small component library in `packages/ui` | CSS modules, a UI kit    | Fast, consistent, easy to theme                                                                        |
| Data fetching (web)     | **TanStack Query**                                               | Hand-written fetch state | Caching, retries, optimistic updates for the instant-feel todo actions                                 |
| Cache and limits        | **Redis**                                                        | none                     | Rate limiting in v1; job queue for reminders in v2                                                     |
| Tests                   | **Vitest** (unit and API), **Playwright** (end to end)           | Jest, Cypress            | Fast, TypeScript-native                                                                                |
| Quality                 | ESLint, Prettier, `tsc --noEmit`, conventional commits           | none                     | Same rules for every project made from the template                                                    |
| Local environment       | **Docker Compose** (Postgres, Redis)                             | Manual installs          | One command, same everywhere                                                                           |
| CI                      | **GitHub Actions** with Turborepo caching                        | none                     | Checks every push                                                                                      |
| Package manager runtime | Node LTS, pnpm through Corepack                                  |                          | Pinned versions in the repo                                                                            |

Versions are taken from the registry at build time and pinned in the lockfile. I checked on 13 Dec 2026 that current releases exist for Turborepo, Next.js, Fastify, Zod, Drizzle, Vitest, Playwright, Tailwind and TanStack Query. The TypeScript major version and Next.js 16 behaviour will be checked for compatibility when the skeleton is built.

### 2.2 Architecture

```mermaid
flowchart LR
  B[Browser] --> W[apps/web<br/>Next.js]
  W -->|typed HTTP, Zod| A[apps/api<br/>Fastify]
  A --> P[(PostgreSQL)]
  A --> R[(Redis<br/>rate limits)]
  W -.imports.-> S[packages/shared<br/>Zod schemas, types]
  A -.imports.-> S
  A -.imports.-> D[packages/db<br/>Drizzle schema, migrations]
  W -.imports.-> U[packages/ui<br/>components, tokens]
```

### 2.3 Repository layout

```
turbo-starter/
  apps/
    web/                 Next.js app (UI)
    api/                 Fastify server
  packages/
    shared/              Zod schemas, types, constants (used by web and api)
    db/                  Drizzle schema, migrations, seed, client
    ui/                  Tailwind components and design tokens
    config/              eslint, tsconfig, prettier presets
  docs/
    01-design.md         this file
    adr/                 one short record per decision
  docker-compose.yml     Postgres and Redis for local development
  turbo.json  pnpm-workspace.yaml  package.json
  .github/workflows/ci.yml
  .env.example
```

The example feature lives in three clearly named places so it can be removed cleanly: `apps/api/src/modules/todos`, `packages/db/src/schema/todos.ts`, `apps/web/app/(app)/`. A `docs/removing-the-example.md` lists them.

### 2.4 How v1 works without login

There is no authentication in v1, but **the data model already has users**:

- Every row carries a `user_id`
- A single default user is created by the seed script
- All data access goes through one function, `getCurrentUserId(request)`, which returns the default user in v1
- In v2 that function reads the logged-in session. Nothing else changes

**Rule that follows:** v1 must not be exposed to the internet. It runs locally or on a private network only. Public hosting waits for v2.

### 2.5 Redis, honestly

A single-user todo list does not need a cache, and adding one would be decoration. In v1 Redis does one real job: **rate limiting** on the API. The template ships the Redis client, health check and the rate-limit plugin so every future project has them. The queue (BullMQ) arrives in v2 with email reminders. No caching layer until measurements show a need.

---

## Part 3: Low-level design

### 3.1 Data model (PostgreSQL)

| Table       | Columns                                                                                                                                                                                                               | Notes                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `users`     | `id` uuid pk, `email` text null unique, `created_at`                                                                                                                                                                  | v1: one seeded row. v2 adds password hash and sessions                      |
| `projects`  | `id` uuid pk, `user_id` fk, `name`, `color`, `archived_at` null, `created_at`                                                                                                                                         | Unique (`user_id`, lower(`name`))                                           |
| `tasks`     | `id` uuid pk, `user_id` fk, `project_id` fk null, `title` (1–200), `notes` text, `due_date` date null, `priority` enum(low, normal, high), `status` enum(open, done), `completed_at` null, `created_at`, `updated_at` | Index (`user_id`, `status`, `due_date`); full-text index on title and notes |
| `tags`      | `id` uuid pk, `user_id` fk, `name`                                                                                                                                                                                    | Unique (`user_id`, lower(`name`))                                           |
| `task_tags` | `task_id` fk, `tag_id` fk                                                                                                                                                                                             | Primary key (`task_id`, `tag_id`); cascade delete                           |

Delete is a real delete in v1, with an undo window handled in the UI (the delete request is sent after the undo period). Migrations are SQL files checked into the repo and run by `pnpm db:migrate`.

### 3.2 API (REST, JSON, all bodies validated by Zod)

| Method and path                                                                          | Purpose                                         |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `GET /health`                                                                            | Liveness, plus database and Redis status        |
| `GET /tasks?view=…&project=&tag=&q=&cursor=` (view is one of today, upcoming, all, done) | List with filters, search and cursor pagination |
| `POST /tasks`                                                                            | Create (quick add sends only a title)           |
| `PATCH /tasks/:id`                                                                       | Update fields, including `status`               |
| `DELETE /tasks/:id`                                                                      | Delete                                          |
| `GET /projects`, `POST /projects`, `PATCH /projects/:id`, `DELETE /projects/:id`         | Manage projects                                 |
| `GET /tags`, `POST /tags`, `DELETE /tags/:id`                                            | Manage tags                                     |

Conventions: plural nouns; ISO dates; one error shape `{ error: { code, message, fields? } }`; status codes used correctly (201, 204, 400, 404, 409, 429); rate limit per client; request id in logs; structured JSON logs. An OpenAPI description is generated from the Zod schemas.

### 3.3 Web app

- Routes: `/` (Today), `/upcoming`, `/all`, `/done`, `/projects/[id]`, `/tags/[name]`, `/settings`
- Layout: sidebar on wide screens, bottom navigation and a slide-over menu on phones
- Quick add input pinned to the top (desktop) or bottom (phone)
- Optimistic updates through TanStack Query so completing a task feels instant, with rollback on error
- Design tokens (colour, spacing, radius, type scale) defined once in `packages/ui`
- Breakpoints: 360, 768, 1280. Touch targets at least 44 px
- Theme follows the system setting and can be switched

### 3.4 Configuration and secrets

One `.env.example`; every variable is validated at start-up by a Zod schema and the process refuses to start with a clear message if one is missing. No secrets in the repo. Local Postgres and Redis passwords are development-only values in `docker-compose.yml`, labelled as such.

### 3.5 Testing

| Level         | Tool                                         | What                                                                           |
| ------------- | -------------------------------------------- | ------------------------------------------------------------------------------ |
| Unit          | Vitest                                       | Pure functions: date views, validation, mapping                                |
| API           | Vitest + Fastify inject, real Postgres in CI | Every endpoint, including error cases and rate limiting                        |
| End to end    | Playwright                                   | Create, complete, filter, search, delete with undo, on phone and desktop sizes |
| Static        | ESLint, `tsc`, Prettier check                | On every push                                                                  |
| Accessibility | axe checks in Playwright                     | No serious violations on the main screens                                      |

### 3.6 CI

GitHub Actions: install with the pnpm cache; start Postgres and Redis service containers; `turbo run lint typecheck test build`; run Playwright on pushes to `main`. Turborepo caches unchanged work. The status badge goes in the README.

---

## Part 4: Plan

| #   | Milestone                                                                                       | Done when                                                              | Estimate |
| --- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------- |
| 1   | Skeleton: workspaces, Turborepo, shared config, CI, Docker Compose                              | `pnpm dev` starts empty web and api; CI green                          | 6–8 h    |
| 2   | Database package: schema, migrations, seed, client                                              | `pnpm db:migrate` and `db:seed` work; tests on the schema              | 5–6 h    |
| 3   | API: tasks, projects, tags, validation, errors, health, rate limit (Redis)                      | All endpoints tested, including failures                               | 10–12 h  |
| 4   | UI package and web app: views, quick add, responsive layout, themes                             | Works at 360, 768 and 1280 px by hand and by test                      | 14–18 h  |
| 5   | End-to-end and accessibility tests, audit numbers in README                                     | Playwright green; scores measured and reported                         | 5–6 h    |
| 6   | Template extraction: removal guide verified, ADRs, README, GitHub "template repository" setting | A fresh project made from the template builds with the example removed | 4–5 h    |

**Estimate: about 44–55 hours.** If time runs short, cut scope in this order: search, keyboard shortcuts, tags, themes. Milestones 1–3 alone already give the reusable back-end template.

---

## Part 5: Risks and open points

| Risk or question                                                         | Handling                                                                                                       |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| **Drizzle vs Prisma**                                                    | Default is Drizzle; say so if you prefer Prisma                                                                |
| **Newest versions may clash** (TypeScript major, Next.js 16, Tailwind 4) | Check compatibility in milestone 1 and pin working versions in an ADR                                          |
| **Template turns into a framework nobody can explain**                   | Keep each package small; every package gets a half-page README; no abstraction without two real uses           |
| **Todo app becomes a time sink**                                         | The v1 scope list is fixed; new ideas go to v2                                                                 |
| **Hosting**                                                              | Out of scope for v1. Decide when auth exists (v2)                                                              |
| **Licence and visibility**                                               | MIT, private while building, public when milestone 6 passes and the repo has been reviewed like the agent repo |

---

## Approval checklist

- [x] Stack as in section 2.1 (Drizzle default confirmed)
- [x] v1 scope as in section 1.5
- [x] Single default user in v1, no public hosting until v2 (section 2.4)
- [x] Redis used only for rate limiting in v1 (section 2.5)
- [x] Scope-cut order if hours are short (section 4)
