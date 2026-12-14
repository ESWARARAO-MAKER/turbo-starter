import { fields, loadEnv as load } from "@starter/env";
import type { EnvSource } from "@starter/env";
import { z } from "zod";

const envSchema = z.object({
  API_PORT: fields.port(4000),
  WEB_ORIGIN: fields.url(),
  DATABASE_URL: z.string().min(1),
  /** Turn on for a hosted database that requires an encrypted connection. */
  DATABASE_SSL: fields.flag(false),
  REDIS_URL: z.string().min(1),
  LOG_LEVEL: fields.logLevel(),
  /** Decides what "today" means for the Today and Upcoming views. */
  APP_TIMEZONE: fields.timezone("UTC"),
});

export type Env = z.infer<typeof envSchema>;

/** Read and check the environment once, at start-up. Stops with a clear message if something is wrong. */
export function loadEnv(source?: EnvSource): Env {
  return load(envSchema, source);
}
