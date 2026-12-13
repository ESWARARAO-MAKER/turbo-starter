import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Task, TaskList } from "@starter/shared";
import { startHarness } from "./test-support/harness.js";
import type { Harness } from "./test-support/harness.js";

let h: Harness;
// Fixed clock: "today" is 2026-12-14 in UTC.
const NOW = new Date("2026-12-14T10:00:00Z");

beforeAll(async () => {
  h = await startHarness({ now: () => NOW });
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.close();
  h = await startHarness({ now: () => NOW });
});

const post = (url: string, payload: unknown) =>
  h.app.inject({ method: "POST", url, payload: payload as object });
const create = async (payload: object): Promise<Task> =>
  (await post("/tasks", payload)).json<Task>();
const list = async (query = ""): Promise<TaskList> =>
  (await h.app.inject({ method: "GET", url: `/tasks${query}` })).json<TaskList>();

describe("create", () => {
  it("creates a task from just a title", async () => {
    const response = await post("/tasks", { title: "  Buy milk  " });
    expect(response.statusCode).toBe(201);
    expect(response.json<Task>()).toMatchObject({
      title: "Buy milk",
      status: "open",
      priority: "normal",
      notes: "",
      dueDate: null,
      tags: [],
    });
  });

  it("reports every bad field in one error shape", async () => {
    const response = await post("/tasks", { title: "", dueDate: "14-12-2026", priority: "urgent" });
    expect(response.statusCode).toBe(400);
    const body = response.json<{ error: { code: string; fields: Record<string, string> } }>();
    expect(body.error.code).toBe("validation_error");
    expect(Object.keys(body.error.fields).sort()).toEqual(["dueDate", "priority", "title"]);
  });

  it("rejects a real-looking but impossible date", async () => {
    expect((await post("/tasks", { title: "x", dueDate: "2026-02-30" })).statusCode).toBe(400);
  });

  it("rejects an unknown project and unknown tags", async () => {
    const ghost = "00000000-0000-4000-8000-0000000000aa";
    expect((await post("/tasks", { title: "x", projectId: ghost })).statusCode).toBe(400);
    expect((await post("/tasks", { title: "x", tagIds: [ghost] })).statusCode).toBe(400);
  });

  it("rejects a body that is not an object", async () => {
    const response = await h.app.inject({
      method: "POST",
      url: "/tasks",
      headers: { "content-type": "application/json" },
      payload: "[1]",
    });
    expect(response.statusCode).toBe(400);
  });
});

describe("update and delete", () => {
  it("completes and reopens a task, tracking completedAt", async () => {
    const task = await create({ title: "Write report" });
    const done = (
      await h.app.inject({ method: "PATCH", url: `/tasks/${task.id}`, payload: { status: "done" } })
    ).json<Task>();
    expect(done.status).toBe("done");
    expect(done.completedAt).toBe(NOW.toISOString());
    const reopened = (
      await h.app.inject({ method: "PATCH", url: `/tasks/${task.id}`, payload: { status: "open" } })
    ).json<Task>();
    expect(reopened.completedAt).toBeNull();
  });

  it("changes only the fields sent", async () => {
    const task = await create({ title: "Keep", notes: "notes stay", priority: "high" });
    const updated = (
      await h.app.inject({
        method: "PATCH",
        url: `/tasks/${task.id}`,
        payload: { title: "Renamed" },
      })
    ).json<Task>();
    expect(updated).toMatchObject({ title: "Renamed", notes: "notes stay", priority: "high" });
  });

  it("rejects an empty update", async () => {
    const task = await create({ title: "x" });
    expect(
      (await h.app.inject({ method: "PATCH", url: `/tasks/${task.id}`, payload: {} })).statusCode,
    ).toBe(400);
  });

  it("returns 404 for a task that does not exist, and 400 for a malformed id", async () => {
    const ghost = "00000000-0000-4000-8000-0000000000aa";
    expect((await h.app.inject({ method: "GET", url: `/tasks/${ghost}` })).statusCode).toBe(404);
    expect(
      (await h.app.inject({ method: "PATCH", url: `/tasks/${ghost}`, payload: { title: "x" } }))
        .statusCode,
    ).toBe(404);
    expect((await h.app.inject({ method: "DELETE", url: `/tasks/${ghost}` })).statusCode).toBe(404);
    expect((await h.app.inject({ method: "GET", url: "/tasks/not-an-id" })).statusCode).toBe(400);
  });

  it("deletes a task", async () => {
    const task = await create({ title: "Temporary" });
    expect((await h.app.inject({ method: "DELETE", url: `/tasks/${task.id}` })).statusCode).toBe(
      204,
    );
    expect((await list()).items).toHaveLength(0);
  });
});

describe("views", () => {
  it("separates today, upcoming, all and done", async () => {
    await create({ title: "overdue", dueDate: "2026-12-10" });
    await create({ title: "today", dueDate: "2026-12-14" });
    await create({ title: "tomorrow", dueDate: "2026-12-15" });
    await create({ title: "undated" });
    const finished = await create({ title: "finished", dueDate: "2026-12-14" });
    await h.app.inject({
      method: "PATCH",
      url: `/tasks/${finished.id}`,
      payload: { status: "done" },
    });

    const titles = async (view: string) => (await list(`?view=${view}`)).items.map((t) => t.title);
    expect((await titles("today")).sort()).toEqual(["overdue", "today"]);
    expect(await titles("upcoming")).toEqual(["tomorrow"]);
    expect(await titles("done")).toEqual(["finished"]);
    expect(await titles("all")).toHaveLength(5);
  });

  it("orders open tasks by due date, undated last, then priority", async () => {
    await create({ title: "no date" });
    await create({ title: "later", dueDate: "2026-12-20" });
    await create({ title: "soon low", dueDate: "2026-12-15", priority: "low" });
    await create({ title: "soon high", dueDate: "2026-12-15", priority: "high" });
    expect((await list()).items.map((t) => t.title)).toEqual([
      "soon high",
      "soon low",
      "later",
      "no date",
    ]);
  });
});

describe("filters, search and paging", () => {
  it("filters by project and by tag", async () => {
    const project = (await post("/projects", { name: "Work" })).json<{ id: string }>();
    const tag = (await post("/tags", { name: "urgent" })).json<{ id: string }>();
    await create({ title: "in project", projectId: project.id });
    await create({ title: "tagged", tagIds: [tag.id] });
    await create({ title: "plain" });
    expect((await list(`?project=${project.id}`)).items.map((t) => t.title)).toEqual([
      "in project",
    ]);
    const tagged = (await list(`?tag=${tag.id}`)).items;
    expect(tagged.map((t) => t.title)).toEqual(["tagged"]);
    expect(tagged[0]?.tags).toEqual([{ id: tag.id, name: "urgent" }]);
  });

  it("replaces tags on update", async () => {
    const a = (await post("/tags", { name: "a" })).json<{ id: string }>();
    const b = (await post("/tags", { name: "b" })).json<{ id: string }>();
    const task = await create({ title: "t", tagIds: [a.id] });
    const updated = (
      await h.app.inject({ method: "PATCH", url: `/tasks/${task.id}`, payload: { tagIds: [b.id] } })
    ).json<Task>();
    expect(updated.tags.map((t) => t.name)).toEqual(["b"]);
  });

  it("searches titles and notes", async () => {
    await create({ title: "Buy groceries", notes: "milk and rice" });
    await create({ title: "Call the bank" });
    expect((await list("?q=rice")).items.map((t) => t.title)).toEqual(["Buy groceries"]);
    expect((await list("?q=bank")).items.map((t) => t.title)).toEqual(["Call the bank"]);
  });

  it("pages with a cursor and ends with null", async () => {
    for (let i = 1; i <= 5; i++) await create({ title: `task ${i}` });
    const first = await list("?limit=2");
    expect(first.items).toHaveLength(2);
    expect(first.nextCursor).not.toBeNull();
    const second = await list(`?limit=2&cursor=${first.nextCursor}`);
    const third = await list(`?limit=2&cursor=${second.nextCursor}`);
    expect(third.items).toHaveLength(1);
    expect(third.nextCursor).toBeNull();
    const all = [...first.items, ...second.items, ...third.items].map((t) => t.id);
    expect(new Set(all).size).toBe(5);
  });

  it("rejects a bad cursor and a bad limit", async () => {
    expect((await h.app.inject({ method: "GET", url: "/tasks?cursor=nonsense" })).statusCode).toBe(
      400,
    );
    expect((await h.app.inject({ method: "GET", url: "/tasks?limit=1000" })).statusCode).toBe(400);
  });
});
