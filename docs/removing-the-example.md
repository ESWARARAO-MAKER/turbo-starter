# Removing the todo example

The todo app exists to prove the template works. Your own project should not carry it. The script does this for you:

```bash
node scripts/new-project.mjs my-app
```

This page explains what it does, so you can do it by hand, or keep part of the example on purpose.

## What the script removes

The authoritative list is `EXAMPLE_PATHS` in `scripts/new-project.mjs`; this is a copy of it.

- `packages/db/src/schema/enums.ts`
- `packages/db/src/schema/projects.ts`
- `packages/db/src/schema/tags.ts`
- `packages/db/src/schema/tasks.ts`
- `packages/db/migrations`
- `packages/shared/src/tasks.ts`
- `packages/shared/src/projects.ts`
- `packages/shared/src/tags.ts`
- `apps/api/src/routes/tasks.ts`
- `apps/api/src/routes/projects.ts`
- `apps/api/src/routes/tags.ts`
- `apps/api/src/tasks.test.ts`
- `apps/api/src/projects-tags.test.ts`
- `apps/web/app/(app)/all`
- `apps/web/app/(app)/done`
- `apps/web/app/(app)/upcoming`
- `apps/web/app/(app)/projects`
- `apps/web/app/(app)/tags`
- `apps/web/components/task-dialog.tsx`
- `apps/web/components/task-row.tsx`
- `apps/web/components/task-screen.tsx`
- `apps/web/components/quick-add.tsx`
- `apps/web/lib/queries.ts`
- `apps/web/lib/dates.ts`
- `apps/web/lib/dates.test.ts`
- `apps/web/lib/use-delete-with-undo.ts`
- `apps/web/lib/use-shortcuts.ts`
- `apps/e2e/tests/flows.spec.ts`
- `apps/e2e/tests/a11y.spec.ts`
- `docs/adr/0002-offset-cursor-and-view-rules.md`
- `docs/adr/0003-web-ui-decisions.md`

## What it puts in their place

The folder `template/skeleton/` holds the small replacement files, laid over the project at the same paths:

| Replaced file                                   | What the replacement does                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------- |
| `packages/db/src/schema/index.ts`               | exports only the `users` table                                            |
| `packages/db/src/seed-data.ts`                  | inserts the default user only                                             |
| `packages/db/src/schema.test.ts`                | tests seeding and the unique email                                        |
| `packages/shared/src/index.ts`                  | exports health, errors and common helpers only                            |
| `apps/api/src/app.ts`                           | registers `/health` and a root route, with a marked place for your routes |
| `apps/api/src/platform.test.ts`                 | the rate-limit and CORS tests, pointed at the root route                  |
| `apps/api/src/test-support/harness.ts`          | empties only the `users` table between tests                              |
| `apps/web/app/layout.tsx`, `app/(app)/page.tsx` | your app's name, and a home page with an API status card                  |
| `apps/web/components/*`                         | a two-link navigation (Home, Settings), no task screens, no shortcuts     |
| `apps/web/lib/api.ts`                           | the request helper and one call, `api.health()`                           |
| `apps/e2e/fixtures.ts`, `tests/smoke.spec.ts`   | a smoke test, a theme test, a layout test and the accessibility checks    |
| `README.md`                                     | a short README for the new project                                        |

## What it keeps on purpose

The `users` table and the default-user seam (`getCurrentUserId`), the error shape, rate limiting through Redis, `/health`, the UI package, themes, toasts, the test-database helpers, CI and the migration-drift check.

## Doing it by hand

1. Delete the paths in the list above.
2. Copy the files from `template/skeleton/` over the project.
3. Delete `packages/db/migrations`, then run `pnpm db:generate` to create a first migration for what is left.
4. Search for the word `starter` and rename the packages and the database to your own name.
5. Run `pnpm turbo run lint typecheck test build` and `pnpm e2e`. All of it should pass before you add anything of your own.

## How this stays true

`.github/workflows/template.yml` makes a fresh project from the template on every push and runs lint, type-check, unit tests, build and the browser tests inside it. If a change to the example breaks the removal, that job fails.
