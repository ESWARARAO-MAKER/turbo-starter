import { z } from "zod";

export type EnvSource = Record<string, string | undefined>;

/**
 * Read and check the environment once, at start-up.
 * On a problem it throws an error that names every bad variable and says what is wrong,
 * but never prints a value, so a mistyped secret does not end up in a log.
 */
export function loadEnv<S extends z.ZodObject>(
  schema: S,
  source: EnvSource = process.env,
): z.output<S> {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment:\n${problems}\nSee .env.example.`);
  }
  return parsed.data;
}

/** Field helpers used by every service, so each one reads these variables the same way. */
export const fields = {
  port: (fallback: number) => z.coerce.number().int().min(1).max(65535).default(fallback),
  logLevel: () =>
    z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  /** An IANA time zone such as Asia/Kolkata. */
  timezone: (fallback = "UTC") =>
    z
      .string()
      .default(fallback)
      .refine(
        (zone) => {
          try {
            new Intl.DateTimeFormat("en", { timeZone: zone });
            return true;
          } catch {
            return false;
          }
        },
        { message: "Not a known time zone name" },
      ),
  /** "true" or "false" (also 1, 0, yes, no). */
  flag: (fallback = false) => z.stringbool().default(fallback),
  url: () => z.url(),
};
