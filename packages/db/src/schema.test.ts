import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createDb } from "./client.js";
import { DEFAULT_USER_ID } from "./constants.js";
import { projects, tags, taskTags, tasks, users } from "./schema/index.js";
import { seed } from "./seed-data.js";
import { TEST_DATABASE_URL } from "./test-support/url.js";

const { db, close } = createDb(TEST_DATABASE_URL);

beforeEach(async () => {
  await db.execute(
    sql`truncate table task_tags, tasks, tags, projects, users restart identity cascade`,
  );
  await db.insert(users).values({ id: DEFAULT_USER_ID });
});
afterAll(() => close());

const userId = DEFAULT_USER_ID;

describe("tasks", () => {
  it("applies defaults", async () => {
    const [row] = await db.insert(tasks).values({ userId, title: "Write tests" }).returning();
    expect(row).toMatchObject({ status: "open", priority: "normal", notes: "", projectId: null });
    expect(row?.createdAt).toBeInstanceOf(Date);
  });

  it("rejects a blank title", async () => {
    await expect(db.insert(tasks).values({ userId, title: "   " })).rejects.toThrow();
  });

  it("rejects a title over 200 characters", async () => {
    await expect(db.insert(tasks).values({ userId, title: "x".repeat(201) })).rejects.toThrow();
  });

  it("finds tasks by full-text search on title and notes", async () => {
    await db.insert(tasks).values([
      { userId, title: "Buy groceries", notes: "milk and rice" },
      { userId, title: "Call the bank", notes: "about the loan" },
    ]);
    const found = await db
      .select({ title: tasks.title })
      .from(tasks)
      .where(
        sql`to_tsvector('english', ${tasks.title} || ' ' || ${tasks.notes}) @@ websearch_to_tsquery('english', 'rice')`,
      );
    expect(found).toEqual([{ title: "Buy groceries" }]);
  });
});

describe("projects and tags", () => {
  it("treats names as unique per user, ignoring case", async () => {
    await db.insert(projects).values({ userId, name: "Home" });
    await expect(db.insert(projects).values({ userId, name: "home" })).rejects.toThrow();
    await expect(
      db.insert(tags).values([
        { userId, name: "Urgent" },
        { userId, name: "urgent" },
      ]),
    ).rejects.toThrow();
  });

  it("keeps a task when its project is deleted", async () => {
    const [project] = await db.insert(projects).values({ userId, name: "Work" }).returning();
    const [task] = await db
      .insert(tasks)
      .values({ userId, title: "Report", projectId: project!.id })
      .returning();
    await db.delete(projects).where(eq(projects.id, project!.id));
    const [after] = await db.select().from(tasks).where(eq(tasks.id, task!.id));
    expect(after?.projectId).toBeNull();
  });

  it("removes tag links when a task is deleted", async () => {
    const [tag] = await db.insert(tags).values({ userId, name: "later" }).returning();
    const [task] = await db.insert(tasks).values({ userId, title: "Tidy desk" }).returning();
    await db.insert(taskTags).values({ taskId: task!.id, tagId: tag!.id });
    await db.delete(tasks).where(eq(tasks.id, task!.id));
    expect(await db.select().from(taskTags)).toHaveLength(0);
    expect(await db.select().from(tags)).toHaveLength(1);
  });

  it("removes everything a user owns when the user is deleted", async () => {
    const [project] = await db.insert(projects).values({ userId, name: "P" }).returning();
    await db.insert(tasks).values({ userId, title: "T", projectId: project!.id });
    await db.delete(users).where(eq(users.id, userId));
    expect(await db.select().from(tasks)).toHaveLength(0);
    expect(await db.select().from(projects)).toHaveLength(0);
  });
});

describe("seed", () => {
  it("creates example data and can run twice without duplicating it", async () => {
    await seed(db);
    await seed(db);
    expect(await db.select().from(users)).toHaveLength(1);
    expect(await db.select().from(projects)).toHaveLength(1);
    expect(await db.select().from(tasks)).toHaveLength(3);
  });
});
