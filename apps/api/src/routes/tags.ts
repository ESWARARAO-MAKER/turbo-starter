import { and, asc, eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { tags } from "@starter/db";
import { createTagSchema, idParamsSchema } from "@starter/shared";
import type { Tag } from "@starter/shared";
import { getCurrentUserId } from "../current-user.js";
import type { AppDeps } from "../deps.js";
import { notFound, parse } from "../errors.js";

export async function tagRoutes(app: FastifyInstance, deps: AppDeps) {
  const { db } = deps;

  app.get("/tags", async (request): Promise<Tag[]> => {
    const userId = getCurrentUserId(request);
    return db
      .select({ id: tags.id, name: tags.name })
      .from(tags)
      .where(eq(tags.userId, userId))
      .orderBy(asc(tags.name));
  });

  app.post("/tags", async (request, reply) => {
    const userId = getCurrentUserId(request);
    const input = parse(createTagSchema, request.body);
    const [row] = await db
      .insert(tags)
      .values({ userId, name: input.name })
      .returning({ id: tags.id, name: tags.name });
    return reply.status(201).send(row);
  });

  app.delete("/tags/:id", async (request, reply) => {
    const userId = getCurrentUserId(request);
    const { id } = parse(idParamsSchema, request.params);
    const deleted = await db
      .delete(tags)
      .where(and(eq(tags.id, id), eq(tags.userId, userId)))
      .returning({ id: tags.id });
    if (deleted.length === 0) throw notFound("Tag");
    return reply.status(204).send();
  });
}
