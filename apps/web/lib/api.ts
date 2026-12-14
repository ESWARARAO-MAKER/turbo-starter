import { ApiError, createApiClient } from "@starter/api-client";
import { projectSchema, tagSchema, taskListSchema, taskSchema } from "@starter/shared";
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

export { ApiError };

const { request } = createApiClient({
  baseUrl: process.env["NEXT_PUBLIC_API_URL"] ?? "http://127.0.0.1:4000",
});

export type TaskFilters = Partial<Pick<ListTasksQuery, "view" | "project" | "tag" | "q">>;

/** One line per API call. The shared client does the fetching, error handling and checking. */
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
