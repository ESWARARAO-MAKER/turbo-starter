import { Writable } from "node:stream";
import { describe, expect, it } from "vitest";
import { createLogger } from "./index.js";

function capture() {
  const lines: Array<Record<string, unknown>> = [];
  const destination = new Writable({
    write(chunk: Buffer, _enc, done) {
      lines.push(JSON.parse(chunk.toString()) as Record<string, unknown>);
      done();
    },
  });
  return { lines, destination };
}

describe("createLogger", () => {
  it("puts the service name and an ISO time on every line", () => {
    const { lines, destination } = capture();
    createLogger({ service: "api", destination }).info("hello");
    expect(lines[0]).toMatchObject({ service: "api", msg: "hello" });
    expect(String(lines[0]?.["time"])).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("respects the level", () => {
    const { lines, destination } = capture();
    const log = createLogger({ service: "api", level: "warn", destination });
    log.info("hidden");
    log.warn("shown");
    expect(lines.map((l) => l["msg"])).toEqual(["shown"]);
  });

  it("is silent when the level is silent", () => {
    const { lines, destination } = capture();
    createLogger({ service: "api", level: "silent", destination }).error("nothing");
    expect(lines).toEqual([]);
  });

  it("redacts secrets at the top level, one level down, and in request headers", () => {
    const { lines, destination } = capture();
    const log = createLogger({ service: "api", destination });
    log.info(
      {
        password: "p1",
        user: { token: "t1" },
        req: { headers: { authorization: "Bearer a1", cookie: "c1", accept: "json" } },
      },
      "login",
    );
    const text = JSON.stringify(lines[0]);
    for (const secret of ["p1", "t1", "Bearer a1", "c1"]) expect(text).not.toContain(secret);
    expect(text).toContain("[redacted]");
    expect(text).toContain("json"); // harmless headers stay
  });
});
