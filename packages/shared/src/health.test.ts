import { describe, expect, it } from "vitest";
import { healthResponseSchema } from "./health.js";

describe("healthResponseSchema", () => {
  it("accepts a valid response", () => {
    expect(healthResponseSchema.parse({ status: "ok", checks: { database: "ok" } }).status).toBe(
      "ok",
    );
  });
  it("rejects an unknown status", () => {
    expect(healthResponseSchema.safeParse({ status: "fine", checks: {} }).success).toBe(false);
  });
});
