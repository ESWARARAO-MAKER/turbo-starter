import { Writable } from "node:stream";
import { DEFAULT_USER_ID, createDb, users } from "@starter/db";
import { testDatabaseUrl } from "@starter/db/testing";
import { createLogger } from "@starter/logger";
import { createProducer, createQueueConnection } from "@starter/queue";
import type { Redis } from "@starter/queue";
import { Queue } from "bullmq";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { WorkerDeps } from "../job.js";
import { countUsers, dailySummary, dailySummaryQueue } from "./daily-summary.js";

const REDIS_URL = `${process.env["TEST_REDIS_URL"] ?? "redis://localhost:6380"}/3`;
const { db, close: closeDb } = createDb(testDatabaseUrl("starter_worker_test"));

const lines: Array<Record<string, unknown>> = [];
const logger = createLogger({
  service: "worker-test",
  destination: new Writable({
    write(chunk: Buffer, _enc, done) {
      lines.push(JSON.parse(chunk.toString()) as Record<string, unknown>);
      done();
    },
  }),
});

let connection: Redis;
beforeAll(() => {
  connection = createQueueConnection(REDIS_URL, "summary-test");
});
afterAll(async () => {
  await connection.quit();
  await closeDb();
});
beforeEach(async () => {
  lines.length = 0;
  await db.execute(sql`truncate table users restart identity cascade`);
  await db.insert(users).values({ id: DEFAULT_USER_ID });
});

describe("daily summary", () => {
  it("counts users", async () => {
    expect(await countUsers(db)).toBe(1);
  });

  it("runs through a real queue and registers its schedule", async () => {
    const deps: WorkerDeps = { db, logger, timezone: "UTC", digestHour: 8 };
    const running = await dailySummary.start(connection, deps);
    const producer = createProducer(dailySummaryQueue, connection);
    const raw = new Queue(dailySummaryQueue.name, { connection });
    try {
      await producer.add({ timezone: "UTC" });
      const end = Date.now() + 8000;
      while (!lines.some((l) => l["msg"] === "Daily summary") && Date.now() < end) {
        await new Promise((r) => setTimeout(r, 25));
      }
      expect(lines.find((l) => l["msg"] === "Daily summary")).toMatchObject({ users: 1 });
      const [scheduler] = await raw.getJobSchedulers();
      expect(scheduler).toMatchObject({ key: "daily-summary", pattern: "0 8 * * *" });
    } finally {
      await running.close(2000);
      await raw.obliterate({ force: true });
      await raw.close();
      await producer.close();
    }
  });
});
