# ADR 0002: opaque offset cursor, and what each view means

Date: 14 Dec 2026. Status: accepted.

**Cursor.** `GET /tasks` pages with an opaque `cursor`. Inside it is an offset. Offset paging can repeat or skip a task if the list changes between two requests. For one person's list that is acceptable, and the sort order (open first, due date with undated last, priority, newest) would make true keyset paging complicated for little gain. Clients treat the cursor as opaque, so it can become keyset paging later without an API change.

**Views.** `today` is open tasks due today or earlier, so overdue tasks do not vanish. `upcoming` is open tasks due after today. `all` is every task, open and done. `done` is completed tasks, newest first. "Today" is decided in the time zone set by `APP_TIMEZONE`, not the server's.

**Rate limiting.** 300 requests a minute per client, counted in Redis so the limit holds across several API processes. `/health` is exempt so monitors never get blocked.

**Not done.** An OpenAPI description generated from the Zod schemas (listed in the design). Added only if a client needs it.
