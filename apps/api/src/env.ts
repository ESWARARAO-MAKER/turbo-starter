import { z } from "zod";

const envSchema = z.object({
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.url(),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  /** Decides what "today" means for the Today and Upcoming views. */
  APP_TIMEZONE: z.string().default("UTC"),
});

export type Env = z.infer<typeof envSchema>;

/** Read and check the environment once, at start-up. Stops with a clear message if something is wrong. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((i) => `  ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment:\n${problems}\nSee .env.example.`);
  }
  return parsed.data;
}
