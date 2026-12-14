import { createDb } from "@starter/db";
import { createLogger } from "@starter/logger";
import { closeRedis, createRedis } from "@starter/redis";
import { buildApp } from "./app.js";
import { loadEnv } from "./env.js";

function readEnv() {
  try {
    return loadEnv();
  } catch (error) {
    // The logger needs the environment, so a bad one is reported plainly, without a stack trace.
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
const env = readEnv();
const logger = createLogger({ service: "api", level: env.LOG_LEVEL });
const { db, close: closeDb } = createDb(env.DATABASE_URL, {
  ssl: env.DATABASE_SSL,
  applicationName: "api",
  onError: (error) => logger.error({ err: error.message }, "Database connection problem"),
});
const redis = createRedis(env.REDIS_URL, { name: "api", logger });
const app = await buildApp({
  db,
  redis,
  logger,
  webOrigin: env.WEB_ORIGIN,
  timezone: env.APP_TIMEZONE,
});

let stopping = false;
async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, "Shutting down");
  try {
    await app.close(); // finishes requests that are already running
    await closeRedis(redis);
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

try {
  await app.listen({ port: env.API_PORT, host: "127.0.0.1" });
} catch (error) {
  logger.fatal({ err: error instanceof Error ? error.message : String(error) }, "Could not start");
  process.exit(1);
}
