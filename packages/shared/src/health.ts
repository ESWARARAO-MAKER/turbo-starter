import { z } from "zod";

/** Shape of GET /health. Shared so the API and the web app agree on it. */
export const healthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  checks: z.record(z.string(), z.enum(["ok", "down", "not_configured"])),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
