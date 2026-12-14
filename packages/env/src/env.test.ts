import { describe, expect, it } from "vitest";
import { z } from "zod";
import { fields, loadEnv } from "./index.js";

const schema = z.object({
  PORT: fields.port(4000),
  LEVEL: fields.logLevel(),
  ZONE: fields.timezone(),
  SSL: fields.flag(),
  ORIGIN: fields.url(),
  SECRET: z.string().min(20),
});
const good = { ORIGIN: "http://localhost:3000", SECRET: "x".repeat(24) };

describe("loadEnv", () => {
  it("applies defaults and converts types", () => {
    expect(loadEnv(schema, good)).toEqual({
      PORT: 4000,
      LEVEL: "info",
      ZONE: "UTC",
      SSL: false,
      ORIGIN: "http://localhost:3000",
      SECRET: "x".repeat(24),
    });
    expect(
      loadEnv(schema, { ...good, PORT: "8080", SSL: "true", ZONE: "Asia/Kolkata" }),
    ).toMatchObject({
      PORT: 8080,
      SSL: true,
      ZONE: "Asia/Kolkata",
    });
  });

  it("names every bad variable at once", () => {
    let message = "";
    try {
      loadEnv(schema, { PORT: "99999", LEVEL: "loud", ZONE: "Mars/Base", SSL: "maybe" });
    } catch (error) {
      message = (error as Error).message;
    }
    for (const name of ["PORT", "LEVEL", "ZONE", "SSL", "ORIGIN", "SECRET"])
      expect(message).toContain(name);
    expect(message).toContain(".env.example");
  });

  it("never prints the value of a bad variable", () => {
    const secret = "short-but-secret";
    let message = "";
    try {
      loadEnv(schema, { ...good, SECRET: secret, PORT: "not-a-number-secret" });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain("SECRET");
    expect(message).not.toContain(secret);
    expect(message).not.toContain("not-a-number-secret");
  });
});
