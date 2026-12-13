import { and, asc, desc, eq, exists, inArray, lte, gt, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { projects, tags, taskTags, tasks } from "@starter/db";
import type { Database } from "@starter/db";
import {
  createTaskSchema,
  idParamsSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from "@starter/shared";
import type { Task, TaskList } from "@starter/shared";
import { getCurrentUserId } from "../current-user.js";
import { todayIn } from "../deps.js";
import type { AppDeps } from "../deps.js";
import { AppError, notFound, parse } from "../errors.js";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Db = Database | Tx;
type Row = typeof tasks.$inferSelect;

const iso = (value: Date | null): string | null => (value ? value.toISOString() : null);

async function toTasks(db: Db, rows: Row[]): Promise<Task[]> {
  if (rows.length === 0) return [];
  const links = await db
    .select({ taskId: taskTags.taskId, id: tags.id, name: tags.name })
    .from(taskTags)
    .innerJoin(tags, eq(tags.id, taskTags.tagId))
    .where(
      inArray(
        taskTags.taskId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(tags.name));
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    notes: row.notes,
    dueDate: row.dueDate,
    priority: row.priority,
    status: row.status,
    projectId: row.projectId,
    tags: links.filter((l) => l.taskId === row.id).map((l) => ({ id: l.id, name: l.name })),
    completedAt: iso(row.completedAt),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

/** Projects and tags must belong to the same user as the task. */
async function checkReferences(
  db: Db,
  userId: string,
  projectId: string | null | undefined,
  tagIds: string[] | undefined,
) {
  if (projectId) {
    const found = await db
      .select({ id: projects.id })
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
    if (found.length === 0)
      throw new AppError(400, "validation_error", "Some fields are invalid", {
        projectId: "No such project",
      });
  }
  const unique = [...new Set(tagIds ?? [])];
  if (unique.length > 0) {
    const found = await db
      .select({ id: tags.id })
      .from(tags)
      .where(and(inArray(tags.id, unique), eq(tags.userId, userId)));
    if (found.length !== unique.length)
      throw new AppError(400, "validation_error", "Some fields are invalid", {
        tagIds: "One or more tags do not exist",
      });
  }
  return unique;
}

function decodeCursor(cursor: string | undefined): number {
  if (!cursor) return 0;
  try {
    const value = (JSON.parse(Buffer.from(cursor, "base64url").toString()) as { o?: unknown }).o;
    if (typeof value === "number" && Number.isInteger(value) && value >= 0) return value;
  } catch {
    /* fall through */
  }
  throw new AppError(400, "validation_error", "Some fields are invalid", {
    cursor: "Not a valid cursor",
  });
}
const encodeCursor = (offset: number) =>
  Buffer.from(JSON.stringify({ o: offset })).toString("base64url");

export async function taskRoutes(app: FastifyInstance, deps: AppDeps) {
  const { db } = deps;
  const now = () => deps.now?.() ?? new Date();

  app.get("/tasks", async (request): Promise<TaskList> => {
    const userId = getCurrentUserId(request);
    const query = parse(listTasksQuerySchema, request.query);
    const today = todayIn(deps.timezone, now());

    const conditions: SQL[] = [eq(tasks.userId, userId)];
    if (query.view === "today")
      conditions.push(eq(tasks.status, "open"), lte(tasks.dueDate, today));
    if (query.view === "upcoming")
      conditions.push(eq(tasks.status, "open"), gt(tasks.dueDate, today));
    if (query.view === "done") conditions.push(eq(tasks.status, "done"));
    if (query.project) conditions.push(eq(tasks.projectId, query.project));
    if (query.tag) {
      conditions.push(
        exists(
          db
            .select({ one: sql`1` })
            .from(taskTags)
            .where(and(eq(taskTags.taskId, tasks.id), eq(taskTags.tagId, query.tag))),
        ),
      );
    }
    if (query.q) {
      conditions.push(
        sql`to_tsvector('english', ${tasks.title} || ' ' || ${tasks.notes}) @@ websearch_to_tsquery('english', ${query.q})`,
      );
    }

    // Open tasks first, soonest due first (no date last), high priority first, newest first.
    // The cursor is an offset: simple and stable enough for one person's list. Keyset paging can replace it later.
    const order =
      query.view === "done"
        ? [desc(tasks.completedAt), desc(tasks.id)]
        : [
            asc(tasks.status),
            sql`${tasks.dueDate} asc nulls last`,
            desc(tasks.priority),
            desc(tasks.createdAt),
            desc(tasks.id),
          ];
    const offset = decodeCursor(query.cursor);
    const rows = await db
      .select()
      .from(tasks)
      .where(and(...conditions))
      .orderBy(...order)
      .limit(query.limit + 1)
      .offset(offset);
    const page = rows.slice(0, query.limit);
    return {
      items: await toTasks(db, page),
      nextCursor: rows.length > query.limit ? encodeCursor(offset + query.limit) : null,
    };
  });

  app.post("/tasks", async (request, reply): Promise<Task> => {
    const userId = getCurrentUserId(request);
    const input = parse(createTaskSchema, request.body);
    const task = await db.transaction(async (tx) => {
      const tagIds = await checkReferences(tx, userId, input.projectId, input.tagIds);
      const [row] = await tx
        .insert(tasks)
        .values({
          userId,
          title: input.title,
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
          ...(input.priority ? { priority: input.priority } : {}),
          ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
        })
        .returning();
      if (!row) throw new Error("insert returned no row");
      if (tagIds.length > 0)
        await tx.insert(taskTags).values(tagIds.map((tagId) => ({ taskId: row.id, tagId })));
      const [full] = await toTasks(tx, [row]);
      return full!;
    });
    return reply.status(201).send(task) as unknown as Task;
  });

  app.get("/tasks/:id", async (request): Promise<Task> => {
    const userId = getCurrentUserId(request);
    const { id } = parse(idParamsSchema, request.params);
    const [row] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
    if (!row) throw notFound("Task");
    return (await toTasks(db, [row]))[0]!;
  });

  app.patch("/tasks/:id", async (request): Promise<Task> => {
    const userId = getCurrentUserId(request);
    const { id } = parse(idParamsSchema, request.params);
    const input = parse(updateTaskSchema, request.body);
    return db.transaction(async (tx) => {
      const tagIds =
        input.tagIds !== undefined
          ? await checkReferences(tx, userId, input.projectId, input.tagIds)
          : undefined;
      if (input.tagIds === undefined) await checkReferences(tx, userId, input.projectId, undefined);
      const changes: Partial<typeof tasks.$inferInsert> = { updatedAt: now() };
      if (input.title !== undefined) changes.title = input.title;
      if (input.notes !== undefined) changes.notes = input.notes;
      if (input.dueDate !== undefined) changes.dueDate = input.dueDate;
      if (input.priority !== undefined) changes.priority = input.priority;
      if (input.projectId !== undefined) changes.projectId = input.projectId;
      if (input.status !== undefined) {
        changes.status = input.status;
        changes.completedAt = input.status === "done" ? now() : null;
      }
      const [row] = await tx
        .update(tasks)
        .set(changes)
        .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
        .returning();
      if (!row) throw notFound("Task");
      if (tagIds !== undefined) {
        await tx.delete(taskTags).where(eq(taskTags.taskId, id));
        if (tagIds.length > 0)
          await tx.insert(taskTags).values(tagIds.map((tagId) => ({ taskId: id, tagId })));
      }
      return (await toTasks(tx, [row]))[0]!;
    });
  });

  app.delete("/tasks/:id", async (request, reply) => {
    const userId = getCurrentUserId(request);
    const { id } = parse(idParamsSchema, request.params);
    const deleted = await db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning({ id: tasks.id });
    if (deleted.length === 0) throw notFound("Task");
    return reply.status(204).send();
  });
}
