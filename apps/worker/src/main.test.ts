import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { testDatabaseUrl } from "@starter/db/testing";
import { describe, expect, it } from "vitest";
import { isAlive } from "./health.js";

const REDIS_URL = `${process.env["TEST_REDIS_URL"] ?? "redis://localhost:6380"}/4`;

describe("the worker process", () => {
  it("starts, writes its heartbeat, and exits cleanly on SIGTERM", async () => {
    const healthFile = path.join(os.tmpdir(), `worker-health-${process.pid}`);
    const child = spawn("node", ["--import", "tsx", "src/main.ts"], {
      cwd: path.resolve(import.meta.dirname, ".."),
      env: {
        PATH: process.env["PATH"] ?? "",
        DATABASE_URL: testDatabaseUrl("starter_worker_test"),
        REDIS_URL,
        LOG_LEVEL: "info",
        HEALTH_FILE: healthFile,
      },
    });
    let output = "";
    child.stdout.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.stderr.on("data", (chunk: Buffer) => (output += chunk.toString()));
    const exited = new Promise<number | null>((resolve) =>
      child.on("exit", (code) => resolve(code)),
    );

    const end = Date.now() + 15_000;
    while (!output.includes("Worker ready") && Date.now() < end)
      await new Promise((r) => setTimeout(r, 50));
    expect(output).toContain("Worker ready");
    expect(isAlive(healthFile)).toBe(true);

    child.kill("SIGTERM");
    expect(await exited).toBe(0);
    expect(output).toContain("Shutting down");
    expect(fs.existsSync(healthFile)).toBe(false); // removed on shutdown, so a stopped worker reads as dead
    expect(isAlive(healthFile)).toBe(false);
  });

  it("refuses to start with a bad environment and says why", async () => {
    const child = spawn("node", ["--import", "tsx", "src/main.ts"], {
      cwd: path.resolve(import.meta.dirname, ".."),
      env: { PATH: process.env["PATH"] ?? "" },
    });
    let output = "";
    child.stderr.on("data", (chunk: Buffer) => (output += chunk.toString()));
    const code = await new Promise<number | null>((resolve) => child.on("exit", (c) => resolve(c)));
    expect(code).toBe(1);
    expect(output).toContain("DATABASE_URL");
    expect(output).toContain("REDIS_URL");
  });
});
