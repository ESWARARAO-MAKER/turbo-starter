import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isAlive, startHeartbeat } from "./health.js";

describe("heartbeat", () => {
  const file = path.join(os.tmpdir(), `heartbeat-test-${process.pid}`);

  it("is alive while beating and dead after stopping", () => {
    const stop = startHeartbeat(file, 50);
    expect(isAlive(file)).toBe(true);
    stop();
    expect(isAlive(file)).toBe(false);
  });

  it("treats an old or missing file as dead", () => {
    expect(isAlive(file)).toBe(false);
    fs.writeFileSync(file, "x");
    expect(isAlive(file, 30_000, Date.now() + 60_000)).toBe(false);
    fs.rmSync(file);
  });
});
