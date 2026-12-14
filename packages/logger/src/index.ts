import { pino } from "pino";
import type { DestinationStream, Logger, LoggerOptions } from "pino";

export type { Logger } from "pino";

/** Keys whose values are replaced with "[redacted]" wherever they appear one or two levels deep. */
export const REDACTED_KEYS = ["authorization", "cookie", "password", "token", "secret", "apiKey"];

const redactPaths = [
  ...REDACTED_KEYS.flatMap((key) => [key, `*.${key}`]),
  "req.headers.authorization",
  "req.headers.cookie",
  'res.headers["set-cookie"]',
];

export interface LoggerConfig {
  /** Shown on every line, so API and worker logs can be told apart. */
  service: string;
  /** One of fatal, error, warn, info, debug, trace, silent. Default: info. */
  level?: string;
  /** Force readable output on or off. Default: on only in a development terminal. */
  pretty?: boolean;
  /** Where to write. Only tests set this. */
  destination?: DestinationStream;
}

function prettyByDefault(): boolean {
  const env = process.env["NODE_ENV"];
  return env !== "production" && env !== "test" && process.stdout.isTTY === true;
}

/** One logger setup for every service: JSON lines in production, readable lines in a dev terminal. */
export function createLogger(config: LoggerConfig): Logger {
  const options: LoggerOptions = {
    level: config.level ?? "info",
    base: { service: config.service },
    redact: { paths: redactPaths, censor: "[redacted]" },
    timestamp: pino.stdTimeFunctions.isoTime,
  };
  if (config.destination) return pino(options, config.destination);
  if (config.pretty ?? prettyByDefault()) {
    return pino({
      ...options,
      transport: {
        target: "pino-pretty",
        options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname" },
      },
    });
  }
  return pino(options);
}
