import { and, asc, eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { projects } from "@starter/db";
import { createProjectSchema, idParamsSchema, updateProjectSchema } from "@starter/shared";
import type { Project } from "@starter/shared";
import { getCurrentUserId } from "../current-user.js";
import type { AppDeps } from "../deps.js";
import { notFound, parse } from "../errors.js";

const toProject = (row: typeof projects.$inferSelect): Project => ({
  id: row.id,
  name: row.name,
  color: row.color,
  archived: row.archivedAt !== null,
  createdAt: row.createdAt.toISOString(),
});

export async function projectRoutes(app: FastifyInstance, deps: AppDeps) {
  const { db } = deps;
  const now = () => deps.now?.() ?? new Date();

  app.get("/projects", async (request): Promise<Project[]> => {
    const userId = getCurrentUserId(request);
    const rows = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, userId))
      .orderBy(asc(projects.name));
    return rows.map(toProject);
  });

  app.post("/projects", async (request, reply) => {
    const userId = getCurrentUserId(request);
    const input = parse(createProjectSchema, request.body);
    const [row] = await db
      .insert(projects)
      .values({ userId, name: input.name, ...(input.color ? { color: input.color } : {}) })
      .returning();
    return reply.status(201).send(toProject(row!));
  });

  app.patch("/projects/:id", async (request): Promise<Project> => {
    const userId = getCurrentUserId(request);
    const { id } = parse(idParamsSchema, request.params);
    const input = parse(updateProjectSchema, request.body);
    const changes: Partial<typeof projects.$inferInsert> = {};
    if (input.name !== undefined) changes.name = input.name;
    if (input.color !== undefined) changes.color = input.color;
    if (input.archived !== undefined) changes.archivedAt = input.archived ? now() : null;
    const [row] = await db
      .update(projects)
      .set(changes)
      .where(and(eq(projects.id, id), eq(projects.userId, userId)))
      .returning();
    if (!row) throw notFound("Project");
    return toProject(row);
  });

  // Tasks in the project are kept; they just lose the project (the database sets project_id to null).
  app.delete("/projects/:id", async (request, reply) => {
    const userId = getCurrentUserId(request);
    const { id } = parse(idParamsSchema, request.params);
    const deleted = await db
      .delete(projects)
      .where(and(eq(projects.id, id), eq(projects.userId, userId)))
      .returning({ id: projects.id });
    if (deleted.length === 0) throw notFound("Project");
    return reply.status(204).send();
  });
}
