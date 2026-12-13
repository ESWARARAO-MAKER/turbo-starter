import {
  errorResponseSchema,
  projectSchema,
  tagSchema,
  taskListSchema,
  taskSchema,
} from "@starter/shared";
import type {
  CreateTask,
  ListTasksQuery,
  Project,
  Tag,
  Task,
  TaskList,
  UpdateTask,
} from "@starter/shared";
import { z } from "zod";

const BASE_URL = process.env["NEXT_PUBLIC_API_URL"] ?? "http://127.0.0.1:4000";

/** What the API said went wrong, in a form the UI can show. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

async function request<S extends z.ZodType>(
  method: string,
  path: string,
  schema: S | null,
  body?: unknown,
): Promise<z.output<S>> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network_error", "Cannot reach the server. Check your connection.");
  }
  if (!response.ok) {
    const parsed = errorResponseSchema.safeParse(await response.json().catch(() => null));
    if (parsed.success)
      throw new ApiError(
        response.status,
        parsed.data.error.code,
        parsed.data.error.message,
        parsed.data.error.fields,
      );
    throw new ApiError(response.status, "unknown_error", "Something went wrong");
  }
  if (schema === null || response.status === 204) return undefined as z.output<S>;
  return (schema as z.ZodType).parse(await response.json()) as z.output<S>;
}

export type TaskFilters = Partial<Pick<ListTasksQuery, "view" | "project" | "tag" | "q">>;

export const api = {
  listTasks(filters: TaskFilters, cursor?: string): Promise<TaskList> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
    if (cursor) params.set("cursor", cursor);
    const query = params.toString();
    return request("GET", `/tasks${query ? `?${query}` : ""}`, taskListSchema);
  },
  createTask: (input: CreateTask): Promise<Task> => request("POST", "/tasks", taskSchema, input),
  updateTask: (id: string, input: UpdateTask): Promise<Task> =>
    request("PATCH", `/tasks/${id}`, taskSchema, input),
  deleteTask: async (id: string): Promise<void> => {
    await request("DELETE", `/tasks/${id}`, null);
  },
  listProjects: (): Promise<Project[]> => request("GET", "/projects", z.array(projectSchema)),
  createProject: (name: string): Promise<Project> =>
    request("POST", "/projects", projectSchema, { name }),
  listTags: (): Promise<Tag[]> => request("GET", "/tags", z.array(tagSchema)),
  createTag: (name: string): Promise<Tag> => request("POST", "/tags", tagSchema, { name }),
};
