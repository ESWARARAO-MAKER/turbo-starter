import type { Database } from "@starter/db";
import { users } from "@starter/db";
import { defineQueue } from "@starter/queue";
import { todayIn } from "@starter/shared";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { defineJob } from "../job.js";

export const dailySummaryQueue = defineQueue(
  "daily-summary",
  z.object({ timezone: z.string().min(1) }),
);

export async function countUsers(db: Database): Promise<number> {
  const [row] = await db.select({ total: sql<number>`count(*)::int` }).from(users);
  return row?.total ?? 0;
}

/**
 * An example job: once a day, count the users and log it. The queue, the schedule, the retries
 * and the database work are all real. Replace the body with your own work (send an email,
 * clean up old rows, call another service) and rename the queue.
 */
export const dailySummary = defineJob({
  queue: dailySummaryQueue,
  async handler({ timezone }, { logger }, { db }) {
    const date = todayIn(timezone, new Date());
    logger.info({ date, users: await countUsers(db) }, "Daily summary");
  },
  schedule: ({ timezone, digestHour }) => ({
    id: "daily-summary",
    pattern: `0 ${digestHour} * * *`,
    timezone,
    data: { timezone },
  }),
});
