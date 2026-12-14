# Using the template

## Start a new project

You need Node 22+, pnpm 12, git and Docker.

```bash
git clone https://github.com/ESWARARAO-MAKER/turbo-starter.git
cd turbo-starter
node scripts/new-project.mjs my-app          # creates ../my-app
```

Options:

| Option             | Meaning                                                               |
| ------------------ | --------------------------------------------------------------------- |
| `--dir <folder>`   | create it somewhere else                                              |
| `--title "My App"` | the name shown in the interface (default: the name with capitals)     |
| `--keep-example`   | keep the todo app and only rename things                              |
| `--no-install`     | copy and rename only; run `pnpm install && pnpm db:generate` yourself |

The name must be lower-case letters, digits and hyphens. It becomes the package scope (`@my-app/web`), and the database, user and Docker volume (`my_app`).

The new folder is not a git repository. Run `git init` and make your first commit. The script never copies `.env`, `node_modules` or build output, because it copies only files git tracks.

## Then

```bash
cd ../my-app
cp .env.example .env
pnpm services:up
pnpm db:migrate && pnpm db:seed
pnpm dev
```

## Add your first feature

1. **Schema.** Add a file in `packages/db/src/schema/`, export it from `index.ts`, run `pnpm db:generate`, review the SQL, then `pnpm db:migrate`.
2. **Shapes.** Add Zod schemas in `packages/shared/src/`. The web app and the API both use them, so they cannot drift.
3. **Route.** Add a file in `apps/api/src/routes/` and register it in `app.ts`. Use `getCurrentUserId(request)` to scope every query to the user.
4. **Test.** Copy the pattern in `apps/api/src/platform.test.ts`: real app, real test database.
5. **Screen.** Add a call to `apps/web/lib/api.ts`, a page under `apps/web/app/(app)/`, and a link in `components/nav-items.tsx`.
6. **Tables in tests.** Add the new table to the `truncate` lists in `apps/api/src/test-support/harness.ts` and `apps/e2e/fixtures.ts`, or tests will see each other's data.

## Rules for Claude Code

The project has a `CLAUDE.md` and skills in `.claude/skills/`. They tell Claude Code to reuse existing components and routes before creating new ones, follow the theme tokens, keep changes simple, design before building, run the checks, and never commit to `main`, `staging` or `production` or merge one environment branch into another. Edit them as the project's own rules change. They guide Claude Code; they do not enforce anything, so turn on branch protection on GitHub as well.

## Things to know before you deploy

- There is no login. Add authentication first (see the README).
- The development passwords in `docker-compose.yml` and `.env.example` are for your laptop only.
- Dependency versions are pinned on purpose. `docs/adr/0001-pin-typescript-6.md` explains the TypeScript pin and the one-day release-age rule in pnpm 12.
