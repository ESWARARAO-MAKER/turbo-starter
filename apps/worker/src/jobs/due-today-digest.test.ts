import { Writable } from "node:stream";
import { DEFAULT_USER_ID, createDb, tasks, users } from "@starter/db";
import { testDatabaseUrl } from "@starter/db/testing";
import { createLogger } from "@starter/logger";
import { createProducer, createQueueConnection } from "@starter/queue";
import type { Redis } from "@starter/queue";
import { todayIn } from "@starter/shared";
import { Queue } from "bullmq";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { WorkerDeps } from "../job.js";
import { countDueToday, dueTodayDigest, dueTodayQueue } from "./due-today-digest.js";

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
  connection = createQueueConnection(REDIS_URL, "digest-test");
});
afterAll(async () => {
  await connection.quit();
  await closeDb();
});
beforeEach(async () => {
  lines.length = 0;
  await db.execute(
    sql`truncate table task_tags, tasks, tags, projects, users restart identity cascade`,
  );
  await db.insert(users).values({ id: DEFAULT_USER_ID });
});

const today = todayIn("UTC", new Date());
const tomorrow = todayIn("UTC", new Date(Date.now() + 86_400_000));

async function seedTasks() {
  const userId = DEFAULT_USER_ID;
  await db.insert(tasks).values([
    { userId, title: "due today 1", dueDate: today },
    { userId, title: "due today 2", dueDate: today },
    { userId, title: "done today", dueDate: today, status: "done" },
    { userId, title: "due tomorrow", dueDate: tomorrow },
    { userId, title: "no date" },
  ]);
}

describe("countDueToday", () => {
  it("counts only open tasks due on the date", async () => {
    await seedTasks();
    expect(await countDueToday(db, today)).toEqual([{ userId: DEFAULT_USER_ID, open: 2 }]);
    expect(await countDueToday(db, tomorrow)).toEqual([{ userId: DEFAULT_USER_ID, open: 1 }]);
  });
  it("returns nothing when nothing is due", async () => {
    await seedTasks();
    expect(await countDueToday(db, "2001-01-01")).toEqual([]);
  });
});

describe("the digest job through a real queue", () => {
  it("runs, counts from the database, and logs the result", async () => {
    await seedTasks();
    const deps: WorkerDeps = { db, logger, timezone: "UTC", digestHour: 8 };
    const running = await dueTodayDigest.start(connection, deps);
    const producer = createProducer(dueTodayQueue, connection);
    const raw = new Queue(dueTodayQueue.name, { connection });
    try {
      await producer.add({ timezone: "UTC" });
      const end = Date.now() + 8000;
      while (!lines.some((l) => l["msg"] === "Due-today digest") && Date.now() < end) {
        await new Promise((r) => setTimeout(r, 25));
      }
      const digest = lines.find((l) => l["msg"] === "Due-today digest");
      expect(digest).toMatchObject({
        date: today,
        users: 1,
        openTasksDueToday: 2,
        queue: "due-today-digest",
      });
      // It also registered its daily schedule, in the app's time zone.
      const [scheduler] = await raw.getJobSchedulers();
      expect(scheduler).toMatchObject({ key: "daily-digest", pattern: "0 8 * * *", tz: "UTC" });
    } finally {
      await running.close(2000);
      await raw.obliterate({ force: true });
      await raw.close();
      await producer.close();
    }
  });
});
