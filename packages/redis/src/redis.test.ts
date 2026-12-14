import { afterEach, describe, expect, it } from "vitest";
import { closeRedis, createRedis } from "./index.js";
import type { Redis } from "./index.js";

const URL = process.env["TEST_REDIS_URL"] ?? "redis://localhost:6380";
const open: Redis[] = [];
afterEach(async () => {
  await Promise.all(open.splice(0).map((r) => closeRedis(r)));
});

describe("createRedis", () => {
  it("connects, answers, and shows its name in CLIENT LIST", async () => {
    const redis = createRedis(URL, { name: "redis-test" });
    open.push(redis);
    expect(await redis.ping()).toBe("PONG");
    expect(await redis.client("GETNAME")).toBe("redis-test");
  });

  it("logs an unreachable server instead of crashing, and only once in a burst", async () => {
    const logged: Array<Record<string, unknown>> = [];
    const redis = createRedis("redis://127.0.0.1:1", {
      name: "dead",
      logger: { error: (object) => logged.push(object) },
    });
    open.push(redis);
    await expect(redis.get("x")).rejects.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 1200));
    expect(logged.length).toBe(1);
    expect(logged[0]).toMatchObject({ client: "dead" });
  });
});

describe("closeRedis", () => {
  it("closes a live connection and is safe to call twice", async () => {
    const redis = createRedis(URL, { name: "closing" });
    await redis.ping();
    await closeRedis(redis);
    expect(redis.status).toBe("end");
    await expect(closeRedis(redis)).resolves.toBeUndefined();
  });

  it("returns even when the server never answers", async () => {
    const redis = createRedis("redis://127.0.0.1:1", { name: "dead2" });
    const started = Date.now();
    await closeRedis(redis, 300);
    expect(Date.now() - started).toBeLessThan(2000);
    expect(redis.status).toBe("end");
  });
});
