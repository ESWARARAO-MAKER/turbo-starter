import { sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createDb } from "./client.js";
import { DEFAULT_USER_ID } from "./constants.js";
import { users } from "./schema/index.js";
import { seed } from "./seed-data.js";
import { TEST_DATABASE_URL } from "./test-support/url.js";

const { db, close } = createDb(TEST_DATABASE_URL);

beforeEach(async () => {
  await db.execute(sql`truncate table users restart identity cascade`);
});
afterAll(() => close());

describe("users", () => {
  it("seeding twice leaves exactly one default user", async () => {
    await seed(db);
    await seed(db);
    const rows = await db.select().from(users);
    expect(rows.map((r) => r.id)).toEqual([DEFAULT_USER_ID]);
  });

  it("rejects a duplicate email", async () => {
    await db.insert(users).values({ email: "a@example.com" });
    await expect(db.insert(users).values({ email: "a@example.com" })).rejects.toThrow();
  });
});
