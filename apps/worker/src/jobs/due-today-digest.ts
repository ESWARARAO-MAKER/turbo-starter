import type { Database } from "@starter/db";
import { tasks } from "@starter/db";
import { defineQueue } from "@starter/queue";
import { todayIn } from "@starter/shared";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { defineJob } from "../job.js";

export const dueTodayQueue = defineQueue(
  "due-today-digest",
  z.object({ timezone: z.string().min(1) }),
);

/** How many open tasks are due on the given date, for each user who has any. */
export async function countDueToday(db: Database, date: string) {
  return db
    .select({ userId: tasks.userId, open: sql<number>`count(*)::int` })
    .from(tasks)
    .where(and(eq(tasks.status, "open"), eq(tasks.dueDate, date)))
    .groupBy(tasks.userId);
}

/**
 * Once a day, count the open tasks due today and log the result. It stands in for the reminder
 * email planned for v2: the queue, the schedule, the retries and the database work are all real,
 * and only the last step (sending something) is missing.
 */
export const dueTodayDigest = defineJob({
  queue: dueTodayQueue,
  async handler({ timezone }, { logger }, { db }) {
    const date = todayIn(timezone, new Date());
    const rows = await countDueToday(db, date);
    const total = rows.reduce((sum, row) => sum + row.open, 0);
    logger.info({ date, users: rows.length, openTasksDueToday: total }, "Due-today digest");
  },
  schedule: ({ timezone, digestHour }) => ({
    id: "daily-digest",
    pattern: `0 ${digestHour} * * *`,
    timezone,
    data: { timezone },
  }),
});
