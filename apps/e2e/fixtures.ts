import { test as base, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { DEFAULT_USER_ID, createDb, users } from "@starter/db";
import { testDatabaseUrl } from "@starter/db/testing";
import { sql } from "drizzle-orm";
import { Redis } from "ioredis";
import { API_URL, REDIS_URL } from "./env.js";

export { expect };

async function post(path: string, body: object): Promise<{ id: string }> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path} failed: ${response.status}`);
  return (await response.json()) as { id: string };
}

export const seed = {
  task: (body: { title: string } & Record<string, unknown>) => post("/tasks", body),
  project: (name: string) => post("/projects", { name }),
  tag: (name: string) => post("/tags", { name }),
};

export function todayUtc(offsetDays = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** Every test starts from an empty database with just the default user, and a fresh rate-limit count. */
export const test = base.extend<{ clean: void }>({
  clean: [
    // Playwright requires the first argument to be a destructuring pattern, even an empty one.
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      const { db, close } = createDb(testDatabaseUrl("starter_e2e"));
      await db.execute(
        sql`truncate table task_tags, tasks, tags, projects, users restart identity cascade`,
      );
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

/** On a phone the projects and tags live in the slide-over menu. */
export async function openNav(page: Page, phone: boolean): Promise<Locator> {
  if (phone) await page.getByRole("button", { name: "Open menu" }).click();
  return phone ? page.getByRole("dialog", { name: "Menu" }) : page.getByRole("complementary");
}

export const row = (page: Page, title: string): Locator =>
  page.getByRole("listitem").filter({ hasText: title });
