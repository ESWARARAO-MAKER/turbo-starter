import type { Database } from "@starter/db";
import type { Logger } from "@starter/logger";
import type { Redis } from "ioredis";

export interface AppDeps {
  db: Database;
  redis?: Redis | undefined;
  /** Without one, the server logs nothing (tests). */
  logger?: Logger | undefined;
  webOrigin: string;
  timezone: string;
  now?: () => Date;
  rateLimit?: { max: number; timeWindow: string };
}

/** Re-exported so existing imports keep working; the function now lives in the shared package. */
export { todayIn } from "@starter/shared";
