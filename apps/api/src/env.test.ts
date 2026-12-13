import { describe, expect, it } from "vitest";
import { loadEnv } from "./env.js";

describe("loadEnv", () => {
  it("accepts a complete environment and applies defaults", () => {
    const env = loadEnv({ WEB_ORIGIN: "http://localhost:3000", DATABASE_URL: "x", REDIS_URL: "y" });
    expect(env.API_PORT).toBe(4000);
    expect(env.APP_TIMEZONE).toBe("UTC");
  });
  it("names what is missing", () => {
    expect(() => loadEnv({})).toThrow(/WEB_ORIGIN/);
  });
});
