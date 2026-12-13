import { Redis } from "ioredis";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { healthResponseSchema } from "@starter/shared";
import { startHarness } from "./test-support/harness.js";
import type { Harness } from "./test-support/harness.js";

const REDIS_URL = process.env["TEST_REDIS_URL"] ?? "redis://localhost:6380";

describe("health", () => {
  let h: Harness;
  let redis: Redis;
  beforeAll(async () => {
    redis = new Redis(REDIS_URL, { maxRetriesPerRequest: 1 });
    h = await startHarness({ redis });
  });
  afterAll(async () => {
    await h.close();
    redis.disconnect();
  });

  it("reports the database and Redis as ok", async () => {
    const response = await h.app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(healthResponseSchema.parse(response.json())).toEqual({
      status: "ok",
      checks: { database: "ok", redis: "ok" },
    });
  });
});

describe("health when Redis is unreachable", () => {
  it("answers 503 with redis down", async () => {
    const dead = new Redis("redis://127.0.0.1:1", {
      maxRetriesPerRequest: 0,
      lazyConnect: true,
      retryStrategy: () => null,
    });
    dead.on("error", () => {});
    const h = await startHarness({ redis: dead });
    const response = await h.app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      status: "degraded",
      checks: { database: "ok", redis: "down" },
    });
    await h.close();
    dead.disconnect();
  });
});

describe("rate limiting through Redis", () => {
  it("answers 429 in the standard error shape after the limit, and shares the count in Redis", async () => {
    const redis = new Redis(REDIS_URL, { maxRetriesPerRequest: 1 });
    await redis.flushdb();
    const h = await startHarness({ redis, rateLimit: { max: 3, timeWindow: "1 minute" } });
    const codes: number[] = [];
    for (let i = 0; i < 5; i++)
      codes.push((await h.app.inject({ method: "GET", url: "/tasks" })).statusCode);
    expect(codes).toEqual([200, 200, 200, 429, 429]);
    const limited = await h.app.inject({ method: "GET", url: "/tasks" });
    expect(limited.json<{ error: { code: string } }>().error.code).toBe("rate_limited");
    expect((await redis.keys("*")).length).toBeGreaterThan(0);
    // Health checks are never limited, so monitors keep working.
    expect((await h.app.inject({ method: "GET", url: "/health" })).statusCode).toBe(200);
    await h.close();
    await redis.flushdb();
    redis.disconnect();
  });
});

describe("unknown routes", () => {
  it("answers 404 in the standard shape", async () => {
    const h = await startHarness();
    const response = await h.app.inject({ method: "GET", url: "/nope" });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: { code: "not_found", message: "No such route" } });
    await h.close();
  });
});

describe("CORS", () => {
  it("lets the web app send PATCH and DELETE from its own origin only", async () => {
    const h = await startHarness();
    const preflight = (origin: string) =>
      h.app.inject({
        method: "OPTIONS",
        url: "/tasks/x",
        headers: { origin, "access-control-request-method": "PATCH" },
      });
    const allowed = await preflight("http://localhost:3000");
    expect(allowed.headers["access-control-allow-methods"]).toMatch(/PATCH/);
    expect(allowed.headers["access-control-allow-methods"]).toMatch(/DELETE/);
    // The header names the one allowed origin, so a browser on any other site is refused.
    expect((await preflight("http://evil.example")).headers["access-control-allow-origin"]).toBe(
      "http://localhost:3000",
    );
    await h.close();
  });
});
