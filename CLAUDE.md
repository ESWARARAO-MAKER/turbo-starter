# Working rules for this repo

Read this first. Keep changes small and in line with what is already here.

## 1. Look before you build

Before creating a component, hook, route, schema, helper or package, **search for an existing one** and reuse it. Look in:

- `packages/ui` (components and tokens) and `apps/web/components`
- `packages/shared` (Zod shapes), `packages/api-client`, `packages/env`, `packages/logger`, `packages/redis`, `packages/queue`, `packages/db`
- `apps/web/lib` (hooks, queries) and `apps/api/src/routes`

Create something new only if nothing fits. When you do, say what you searched and why it did not fit.
The page `/design` lists every UI component; if a component is not there, it is not shared yet.

## 2. Follow the theme

- Colours, fonts and radii come from the tokens in `packages/ui/src/theme.css`. No raw colour values, no new CSS framework, no inline styles for look.
- Everything must work in light and dark. Controls are at least 44 px tall. Focus must be visible.
- New shared UI goes in `packages/ui` and on the `/design` page. App-specific UI stays in `apps/web/components`.
- Call the API only through `apps/web/lib/api.ts` (built on `@starter/api-client`), never with a bare `fetch`.

## 3. Keep it simple

- Smallest change that works. No new abstraction until there are two real uses.
- No new dependency without saying why. Pin the exact version, and pick one at least 3 days old (the pnpm 12 release-age rule rejects newer ones).
- Do not add error handling, options or settings nobody asked for.

## 4. Design before code

For anything new (a feature, a package, a change of approach) write or update the requirements and the design in `docs/` and get them agreed **before** writing code. Record big decisions as a short file in `docs/adr/`.

## 5. Run the checks

Before saying a change is done:

```bash
pnpm format:check
pnpm turbo run lint typecheck test build
```

If you touched the web app or the API, also run `pnpm e2e`. Tests need `pnpm services:up` first. Say what you ran and what you did not run. Use the `before-you-finish` skill.

## 6. Git

- Work on a branch. **Never commit directly to `main`, `staging` or `production`.**
- **Never merge one environment branch into another** (for example `staging` into `main`) unless the user asks for exactly that in the current message. Open a pull request instead.
- Never force-push. Never rewrite pushed history.
- Never commit `.env` or any secret. Only `.env.example` is tracked.
- Stage files by name; do not use `git add -A` blindly.

## 7. Where things live

| Path                            | What                                                           |
| ------------------------------- | -------------------------------------------------------------- |
| `apps/web`                      | Next.js screens, `lib/api.ts`, `lib/queries.ts`                |
| `apps/api`                      | Fastify routes (`src/routes`), `getCurrentUserId` for scoping  |
| `apps/worker`                   | Background jobs (`src/jobs`), one `defineJob` each             |
| `packages/db`                   | Drizzle schema, migrations (`pnpm db:generate`), test database |
| `packages/shared`               | Zod schemas and types used by web and API                      |
| `packages/ui`                   | Tokens and components                                          |
| `packages/queue`, `redis`, etc. | Shared server parts, each with a README                        |

Skills in `.claude/skills/`: `add-ui-component`, `add-api-route`, `add-queue-job`, `before-you-finish`.
