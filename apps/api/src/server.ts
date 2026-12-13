import { createDb } from "@starter/db";
import { Redis } from "ioredis";
import { buildApp } from "./app.js";
import { loadEnv } from "./env.js";

const env = loadEnv();
const { db, close } = createDb(env.DATABASE_URL);
const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1, lazyConnect: false });
const app = await buildApp({ db, redis, webOrigin: env.WEB_ORIGIN, timezone: env.APP_TIMEZONE });

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void app.close().finally(async () => {
      redis.disconnect();
      await close();
      process.exit(0);
    });
  });
}

try {
  await app.listen({ port: env.API_PORT, host: "127.0.0.1" });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
