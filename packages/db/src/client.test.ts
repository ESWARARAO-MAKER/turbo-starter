import { sql } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { createDb } from "./client.js";
import type { DbOptions } from "./client.js";
import { TEST_DATABASE_URL } from "./test-support/url.js";

const open: Array<() => Promise<void>> = [];
function connect(options?: DbOptions) {
  const client = createDb(TEST_DATABASE_URL, options);
  open.push(client.close);
  return client;
}
afterEach(async () => {
  await Promise.all(open.splice(0).map((close) => close()));
});

describe("createDb settings", () => {
  it("cancels a statement that runs longer than the timeout", async () => {
    const { db } = connect({ statementTimeoutMs: 200 });
    // Drizzle wraps the Postgres error, so look at the original one inside.
    const error = await db.execute(sql`select pg_sleep(2)`).catch((e: unknown) => e as Error);
    expect((error as Error).cause).toMatchObject({
      message: expect.stringMatching(/statement timeout/),
    });
  });

  it("lets a long statement run when the timeout is turned off (used for migrations)", async () => {
    const { db } = connect({ statementTimeoutMs: 0 });
    await expect(db.execute(sql`select pg_sleep(0.4)`)).resolves.toBeDefined();
  });

  it("uses a 15 second timeout by default", async () => {
    const { db } = connect();
    const result = await db.execute(sql`show statement_timeout`);
    expect(result.rows[0]).toEqual({ statement_timeout: "15s" });
  });

  it("names the connection so it shows in pg_stat_activity", async () => {
    const { db } = connect({ applicationName: "client-test" });
    const result = await db.execute(sql`show application_name`);
    expect(result.rows[0]).toEqual({ application_name: "client-test" });
  });

  it("limits the pool size", async () => {
    const { pool } = connect({ max: 3 });
    expect(pool.options.max).toBe(3);
  });

  it("reports an idle-connection failure to onError instead of crashing", async () => {
    const errors: Error[] = [];
    const { pool } = connect({ onError: (error) => errors.push(error) });
    pool.emit("error", new Error("connection lost"));
    expect(errors.map((e) => e.message)).toEqual(["connection lost"]);
  });
});
