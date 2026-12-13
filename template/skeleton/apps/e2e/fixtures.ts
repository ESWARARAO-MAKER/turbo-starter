import { test as base, expect } from "@playwright/test";
import { DEFAULT_USER_ID, createDb, users } from "@starter/db";
import { testDatabaseUrl } from "@starter/db/testing";
import { sql } from "drizzle-orm";
import { Redis } from "ioredis";
import { REDIS_URL } from "./env.js";

export { expect };

/** Every test starts from an empty database with just the default user, and a fresh rate-limit count. */
export const test = base.extend<{ clean: void }>({
  clean: [
    // Playwright requires the first argument to be a destructuring pattern, even an empty one.
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      const { db, close } = createDb(testDatabaseUrl("starter_e2e"));
      // Add your own tables to this list as you create them.
      await db.execute(sql`truncate table users restart identity cascade`);
      await db.insert(users).values({ id: DEFAULT_USER_ID });
      await close();
      const redis = new Redis(REDIS_URL, { maxRetriesPerRequest: 1 });
      await redis.flushdb();
      redis.disconnect();
      await use();
    },
    { auto: true },
  ],
});

export const isPhone = (testInfo: { project: { name: string } }) =>
  testInfo.project.name === "phone";
