---
name: before-you-finish
description: Use before saying a change is done or opening a pull request. Lists the checks to run and what to report.
---

# Before you finish

1. `pnpm services:up` if tests need Postgres and Redis (wait until they are healthy).
2. `pnpm format:check`. Fix with `pnpm format`.
3. `pnpm turbo run lint typecheck test build`.
4. Web or API changes: `pnpm e2e`.
5. Schema changes: `pnpm db:generate` must say "No schema changes" afterwards.
6. `git status`: no `.env`, no stray files, only what you meant to change. Check you are not on `main`, `staging` or `production`.

Report: what you changed, what you ran with the result, and anything you did not run or could not verify. If a check failed, say so with the output. Do not describe a change as working without having run it.
