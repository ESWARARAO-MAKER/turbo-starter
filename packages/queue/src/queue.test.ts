import { randomUUID } from "node:crypto";
import { createLogger } from "@starter/logger";
import { Queue } from "bullmq";
import { afterEach, beforeAll, afterAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { createProducer, createQueueConnection, defineQueue, startWorker } from "./index.js";
import type { Redis, RunningWorker } from "./index.js";

// Database 2: the API tests empty database 0, the e2e tests use 1, the worker tests 3 and 4.
const URL = `${process.env["TEST_REDIS_URL"] ?? "redis://localhost:6380"}/2`;
const logger = createLogger({ service: "queue-test", level: "silent" });
const schema = z.object({ n: z.number() });

let connection: Redis;
beforeAll(() => {
  connection = createQueueConnection(URL, "queue-test");
});
afterAll(async () => {
  await connection.quit();
});

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const clean of cleanups.splice(0).reverse()) await clean();
});

/** A queue with a name nobody else uses, removed when the test ends. */
function fresh() {
  const def = defineQueue(`test-${randomUUID()}`, schema);
  const producer = createProducer(def, connection);
  const raw = new Queue(def.name, { connection });
  cleanups.push(async () => {
    await raw.obliterate({ force: true });
    await raw.close();
    await producer.close();
  });
  return { def, producer, raw };
}
function run(worker: RunningWorker) {
  cleanups.push(() => worker.close(2000));
  return worker;
}
async function until(check: () => boolean | Promise<boolean>, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("Timed out waiting");
}

describe("jobs", () => {
  it("runs a job with its checked data", async () => {
    const { def, producer } = fresh();
    const seen: number[] = [];
    run(startWorker(def, connection, async (data) => void seen.push(data.n), { logger }));
    await producer.add({ n: 7 });
    await until(() => seen.length === 1);
    expect(seen).toEqual([7]);
  });

  it("rejects bad data when adding, and queues nothing", async () => {
    const { producer, raw } = fresh();
    await expect(producer.add({ n: "seven" } as unknown as { n: number })).rejects.toThrow();
    expect(await raw.getJobCountByTypes("waiting", "delayed", "active")).toBe(0);
  });

  it("retries a failed job and then succeeds", async () => {
    const { def, producer } = fresh();
    const attempts: number[] = [];
    run(
      startWorker(
        def,
        connection,
        async (_data, context) => {
          attempts.push(context.attempt);
          if (context.attempt < 3) throw new Error("not yet");
        },
        { logger },
      ),
    );
    await producer.add({ n: 1 }, { backoff: { type: "fixed", delay: 30 } });
    await until(() => attempts.length === 3);
    expect(attempts).toEqual([1, 2, 3]);
  });

  it("gives up after the last attempt and keeps the failure", async () => {
    const { def, producer, raw } = fresh();
    let calls = 0;
    run(
      startWorker(
        def,
        connection,
        async () => {
          calls += 1;
          throw new Error("always");
        },
        { logger },
      ),
    );
    await producer.add({ n: 1 }, { attempts: 2, backoff: { type: "fixed", delay: 30 } });
    await until(async () => (await raw.getFailedCount()) === 1);
    expect(calls).toBe(2);
  });

  it("does not retry a job whose stored data is invalid", async () => {
    const { def, raw } = fresh();
    let calls = 0;
    run(startWorker(def, connection, async () => void (calls += 1), { logger }));
    await raw.add(def.name, { n: "not a number" }, { attempts: 3 });
    await until(async () => (await raw.getFailedCount()) === 1);
    expect(calls).toBe(0);
    const [failed] = await raw.getFailed();
    expect(failed?.attemptsMade).toBe(1);
  });
});

describe("repeating jobs", () => {
  it("creates one schedule, and updates it when called again", async () => {
    const { producer, raw } = fresh();
    await producer.schedule("daily", { pattern: "0 8 * * *", timezone: "Asia/Kolkata" }, { n: 1 });
    await producer.schedule("daily", { pattern: "30 9 * * *", timezone: "Asia/Kolkata" }, { n: 2 });
    const schedulers = await raw.getJobSchedulers();
    expect(schedulers).toHaveLength(1);
    expect(schedulers[0]).toMatchObject({
      key: "daily",
      pattern: "30 9 * * *",
      tz: "Asia/Kolkata",
    });
  });

  it("runs the scheduled job", async () => {
    const { def, producer } = fresh();
    const seen: number[] = [];
    run(startWorker(def, connection, async (data) => void seen.push(data.n), { logger }));
    await producer.schedule("every-second", { pattern: "* * * * * *" }, { n: 5 });
    await until(() => seen.length >= 1, 8000);
    expect(seen[0]).toBe(5);
  });
});

describe("shutdown", () => {
  it("waits for a running job to finish before closing", async () => {
    const { def, producer } = fresh();
    let started = false;
    let finished = false;
    const worker = startWorker(
      def,
      connection,
      async () => {
        started = true;
        await new Promise((r) => setTimeout(r, 600));
        finished = true;
      },
      { logger },
    );
    await producer.add({ n: 1 });
    await until(() => started);
    await worker.close(5000);
    expect(finished).toBe(true);
  });

  it("cuts a job off after the timeout", async () => {
    const { def, producer } = fresh();
    let started = false;
    const worker = startWorker(
      def,
      connection,
      async () => {
        started = true;
        await new Promise((r) => setTimeout(r, 5000));
      },
      { logger },
    );
    await producer.add({ n: 1 });
    await until(() => started);
    const began = Date.now();
    await worker.close(300);
    expect(Date.now() - began).toBeLessThan(3000);
  });
});
