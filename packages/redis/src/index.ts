import { Redis } from "ioredis";

export type { Redis } from "ioredis";

/** The part of a logger this package needs, so it does not depend on any logger library. */
export interface LogLike {
  error(object: Record<string, unknown>, message: string): void;
  info?(object: Record<string, unknown>, message: string): void;
}

export interface RedisConfig {
  /** Shows up in `CLIENT LIST`, so you can tell which service holds which connection. */
  name: string;
  logger?: LogLike;
  /** Commands wait for the connection up to this many retries, then fail. Default 1. */
  maxRetriesPerRequest?: number | null;
}

/**
 * One way to make a Redis client. Reconnects with a growing, capped delay, logs connection
 * errors instead of crashing on an unhandled "error" event, and names the connection.
 */
export function createRedis(url: string, config: RedisConfig): Redis {
  const redis = new Redis(url, {
    connectionName: config.name,
    maxRetriesPerRequest:
      config.maxRetriesPerRequest === undefined ? 1 : config.maxRetriesPerRequest,
    retryStrategy: (attempt) => Math.min(attempt * 200, 3000),
  });
  let lastLogged = 0;
  redis.on("error", (error: Error) => {
    // A down server fires this on every retry; log at most once every 5 seconds.
    const now = Date.now();
    if (now - lastLogged < 5000) return;
    lastLogged = now;
    config.logger?.error({ err: error.message, client: config.name }, "Redis connection problem");
  });
  return redis;
}

/** Finish pending commands, then close. Falls back to cutting the connection after the timeout. */
export async function closeRedis(redis: Redis, timeoutMs = 2000): Promise<void> {
  const ended = () => redis.status === "end";
  if (ended()) return;
  await Promise.race([
    redis.quit().then(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]).catch(() => undefined);
  // The quit reply arrives just before the socket closes, so wait for the real end of the connection.
  if (ended()) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 500);
    redis.once("end", () => {
      clearTimeout(timer);
      resolve();
    });
    redis.disconnect();
  });
}
