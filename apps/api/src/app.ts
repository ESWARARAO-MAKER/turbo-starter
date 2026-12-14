import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import type { FastifyInstance } from "fastify";
import type { AppDeps } from "./deps.js";
import { errorHandler } from "./errors.js";
import { healthRoutes } from "./routes/health.js";
import { projectRoutes } from "./routes/projects.js";
import { tagRoutes } from "./routes/tags.js";
import { taskRoutes } from "./routes/tasks.js";

/** Build the server without starting it, so tests can call it directly. */
export async function buildApp(deps: AppDeps): Promise<FastifyInstance> {
  // pino's Logger is a valid Fastify logger; the cast only widens the type to the common one.
  const app = Fastify({
    ...(deps.logger ? { loggerInstance: deps.logger } : { logger: false }),
    genReqId: () => crypto.randomUUID(),
  }) as unknown as FastifyInstance;

  app.setErrorHandler(errorHandler);
  app.setNotFoundHandler((_request, reply) =>
    reply.status(404).send({ error: { code: "not_found", message: "No such route" } }),
  );

  await app.register(cors, {
    origin: deps.webOrigin,
    methods: ["GET", "HEAD", "POST", "PATCH", "DELETE"],
  });
  await app.register(rateLimit, {
    max: deps.rateLimit?.max ?? 300,
    timeWindow: deps.rateLimit?.timeWindow ?? "1 minute",
    ...(deps.redis ? { redis: deps.redis } : {}),
    allowList: (request) => request.url === "/health",
  });

  await app.register(healthRoutes, deps);
  await app.register(taskRoutes, deps);
  await app.register(projectRoutes, deps);
  await app.register(tagRoutes, deps);

  return app;
}
