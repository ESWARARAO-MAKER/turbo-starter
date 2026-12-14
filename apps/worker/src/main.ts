import { createDb } from "@starter/db";
import { createLogger } from "@starter/logger";
import { createQueueConnection } from "@starter/queue";
import { closeRedis } from "@starter/redis";
import { loadEnv } from "./env.js";
import { startHeartbeat } from "./health.js";
import type { RunningJob } from "./job.js";
import { jobs } from "./jobs/index.js";

function readEnv() {
  try {
    return loadEnv();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
const env = readEnv();
const logger = createLogger({ service: "worker", level: env.LOG_LEVEL });
const { db, close: closeDb } = createDb(env.DATABASE_URL, {
  ssl: env.DATABASE_SSL,
  applicationName: "worker",
  onError: (error) => logger.error({ err: error.message }, "Database connection problem"),
});
const connection = createQueueConnection(env.REDIS_URL, "worker", logger);
const deps = { db, logger, timezone: env.APP_TIMEZONE, digestHour: env.DIGEST_HOUR };

// Signal handlers come first, so a stop request that arrives while starting up is still handled cleanly.
let stopping = false;
const heartbeat: { stop?: () => void } = {};
const running: RunningJob[] = [];
async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, "Shutting down");
  try {
    heartbeat.stop?.();
    // Stop taking jobs and let running ones finish (up to 30 s).
    await Promise.all(running.map((job) => job.close(30_000)));
    await closeRedis(connection);
    await closeDb();
    process.exit(0);
  } catch (error) {
    logger.error(
      { err: error instanceof Error ? error.message : String(error) },
      "Shutdown failed",
    );
    process.exit(1);
  }
}
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => void shutdown(signal));

running.push(...(await Promise.all(jobs.map((job) => job.start(connection, deps)))));
heartbeat.stop = startHeartbeat(env.HEALTH_FILE);
logger.info({ jobs: jobs.map((j) => j.name) }, "Worker ready");
