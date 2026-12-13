# APP_NAME_PLACEHOLDER

Made from [turbo-starter](https://github.com/ESWARARAO-MAKER/turbo-starter): a pnpm and Turborepo monorepo with a Next.js web app, a Fastify API, Postgres through Drizzle, Redis, shared Zod schemas, a small accessible UI package, and end-to-end and accessibility tests.

## Run it

You need Node 22+, pnpm 12 and Docker.

```bash
cp .env.example .env
pnpm install
pnpm services:up          # Postgres on :5434 and Redis on :6380
pnpm db:migrate && pnpm db:seed
pnpm dev                  # web on http://localhost:3000, API on http://localhost:4000
```

## What is where

| Folder            | What it holds                                                                    |
| ----------------- | -------------------------------------------------------------------------------- |
| `apps/web`        | Next.js app (App Router, Tailwind 4, TanStack Query)                             |
| `apps/api`        | Fastify API: validation, one error shape, rate limiting through Redis, `/health` |
| `apps/e2e`        | Playwright tests and axe accessibility checks, run against a production build    |
| `packages/db`     | Drizzle schema, migrations, seed, test-database helpers                          |
| `packages/shared` | Zod schemas shared by the web app and the API                                    |
| `packages/ui`     | Design tokens (light and dark) and small accessible components                   |
| `packages/config` | Shared TypeScript and ESLint settings                                            |

## Checks

```bash
pnpm turbo run lint typecheck test build
pnpm format:check
pnpm e2e                  # needs pnpm services:up and Chrome installed
```

CI runs the same checks, and also fails if the migrations do not match the schema.

## Before you put this on the internet

There is no login yet. Every request acts as one seeded default user (`getCurrentUserId` in `apps/api/src/current-user.ts` is the single place to change). Add authentication before you deploy anything that holds real data.

Decisions made while building the template are in `docs/adr`.
