import { sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { healthResponseSchema } from "@starter/shared";
import type { HealthResponse } from "@starter/shared";
import type { AppDeps } from "../deps.js";

async function check(run: () => Promise<unknown>): Promise<"ok" | "down"> {
  try {
    await Promise.race([
      run(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 2000)),
    ]);
    return "ok";
  } catch {
    return "down";
  }
}

export async function healthRoutes(app: FastifyInstance, deps: AppDeps) {
  app.get("/health", async (_request, reply): Promise<HealthResponse> => {
    const checks: HealthResponse["checks"] = {
      database: await check(() => deps.db.execute(sql`select 1`)),
      redis: deps.redis ? await check(() => deps.redis!.ping()) : "not_configured",
    };
    const healthy = Object.values(checks).every((v) => v === "ok" || v === "not_configured");
    const response = healthResponseSchema.parse({ status: healthy ? "ok" : "degraded", checks });
    if (!healthy) reply.status(503);
    return response;
  });
}
