import { fields, loadEnv as load } from "@starter/env";
import type { EnvSource } from "@starter/env";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DATABASE_SSL: fields.flag(false),
  REDIS_URL: z.string().min(1),
  LOG_LEVEL: fields.logLevel(),
  /** Decides what "today" means for the daily digest. */
  APP_TIMEZONE: fields.timezone("UTC"),
  /** Hour of the day (0 to 23, in APP_TIMEZONE) when the daily digest runs. */
  DIGEST_HOUR: z.coerce.number().int().min(0).max(23).default(8),
  /** The worker touches this file every few seconds; `pnpm --filter @starter/worker health` checks it. */
  HEALTH_FILE: z.string().min(1).default("/tmp/starter-worker-health"),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source?: EnvSource): Env {
  return load(envSchema, source);
}
