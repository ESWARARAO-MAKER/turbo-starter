---
name: add-api-route
description: Use when adding or changing an API endpoint, a database table, or the web app's call to it.
---

# Add an API route

1. **Search first.** Look at `apps/api/src/routes` and `packages/shared/src` for an existing route or schema you can extend.
2. **Table (if new).** A file in `packages/db/src/schema/`, exported from `index.ts`. Run `pnpm db:generate`, read the SQL, then `pnpm db:migrate`. Commit the migration.
3. **Shapes.** Zod schemas in `packages/shared/src`, used by both the API and the web app. Errors use the shared error shape (`{ error: { code, message, fields? } }`).
4. **Route.** A file in `apps/api/src/routes`, registered in `apps/api/src/app.ts`. Scope every query with `getCurrentUserId(request)`. Validate input with the shared schema.
5. **Test.** Follow `apps/api/src/platform.test.ts`: real app, real test database. Add the new table to the `truncate` lists in `apps/api/src/test-support/harness.ts` and `apps/e2e/fixtures.ts`, or tests will see each other's data.
6. **Web.** One line in `apps/web/lib/api.ts` using `request(method, path, schema, body?)`. Query helpers go in `apps/web/lib/queries.ts`. No bare `fetch`.
7. Run the `before-you-finish` skill.
