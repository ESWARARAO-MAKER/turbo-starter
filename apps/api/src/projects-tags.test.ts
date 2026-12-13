import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Project, Tag, Task } from "@starter/shared";
import { startHarness } from "./test-support/harness.js";
import type { Harness } from "./test-support/harness.js";

let h: Harness;
beforeEach(async () => {
  if (h) await h.close();
  h = await startHarness();
});
afterAll(() => h.close());

const send = (method: "POST" | "PATCH" | "DELETE" | "GET", url: string, payload?: object) =>
  h.app.inject({ method, url, ...(payload ? { payload } : {}) });
const ghost = "00000000-0000-4000-8000-0000000000aa";

describe("projects", () => {
  it("creates, lists, renames, archives and deletes", async () => {
    const created = (
      await send("POST", "/projects", { name: "  Work ", color: "#16a34a" })
    ).json<Project>();
    expect(created).toMatchObject({ name: "Work", color: "#16a34a", archived: false });

    const renamed = (
      await send("PATCH", `/projects/${created.id}`, { name: "Office" })
    ).json<Project>();
    expect(renamed.name).toBe("Office");
    const archived = (
      await send("PATCH", `/projects/${created.id}`, { archived: true })
    ).json<Project>();
    expect(archived.archived).toBe(true);
    expect((await send("GET", "/projects")).json<Project[]>()).toHaveLength(1);

    expect((await send("DELETE", `/projects/${created.id}`)).statusCode).toBe(204);
    expect((await send("GET", "/projects")).json<Project[]>()).toHaveLength(0);
  });

  it("answers 409 for a duplicate name regardless of case", async () => {
    await send("POST", "/projects", { name: "Home" });
    const response = await send("POST", "/projects", { name: "home" });
    expect(response.statusCode).toBe(409);
    expect(response.json<{ error: { code: string } }>().error.code).toBe("conflict");
  });

  it("validates input", async () => {
    expect((await send("POST", "/projects", { name: "" })).statusCode).toBe(400);
    expect((await send("POST", "/projects", { name: "x", color: "red" })).statusCode).toBe(400);
    expect((await send("PATCH", `/projects/${ghost}`, { name: "x" })).statusCode).toBe(404);
    expect((await send("DELETE", `/projects/${ghost}`)).statusCode).toBe(404);
  });

  it("keeps tasks when their project is deleted", async () => {
    const project = (await send("POST", "/projects", { name: "Temp" })).json<Project>();
    const task = (
      await send("POST", "/tasks", { title: "Survivor", projectId: project.id })
    ).json<Task>();
    await send("DELETE", `/projects/${project.id}`);
    const after = (await send("GET", `/tasks/${task.id}`)).json<Task>();
    expect(after.projectId).toBeNull();
  });
});

describe("tags", () => {
  it("creates, lists in name order and deletes", async () => {
    await send("POST", "/tags", { name: "zeta" });
    const alpha = (await send("POST", "/tags", { name: "alpha" })).json<Tag>();
    expect((await send("GET", "/tags")).json<Tag[]>().map((t) => t.name)).toEqual([
      "alpha",
      "zeta",
    ]);
    expect((await send("DELETE", `/tags/${alpha.id}`)).statusCode).toBe(204);
    expect((await send("GET", "/tags")).json<Tag[]>()).toHaveLength(1);
  });

  it("answers 409 for a duplicate and 404 for a missing tag", async () => {
    await send("POST", "/tags", { name: "Urgent" });
    expect((await send("POST", "/tags", { name: "urgent" })).statusCode).toBe(409);
    expect((await send("DELETE", `/tags/${ghost}`)).statusCode).toBe(404);
  });

  it("removes a deleted tag from tasks", async () => {
    const tag = (await send("POST", "/tags", { name: "temp" })).json<Tag>();
    const task = (await send("POST", "/tasks", { title: "Tagged", tagIds: [tag.id] })).json<Task>();
    await send("DELETE", `/tags/${tag.id}`);
    expect((await send("GET", `/tasks/${task.id}`)).json<Task>().tags).toEqual([]);
  });
});
