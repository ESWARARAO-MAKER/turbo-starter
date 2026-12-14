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

/** Today's date (YYYY-MM-DD) in the configured time zone. */
export function todayIn(timezone: string, now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
