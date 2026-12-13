"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InfiniteData } from "@tanstack/react-query";
import type { CreateTask, Task, TaskList, UpdateTask } from "@starter/shared";
import { api } from "./api";
import type { TaskFilters } from "./api";

type TaskPages = InfiniteData<TaskList, string | undefined>;

export const keys = {
  tasks: ["tasks"] as const,
  list: (filters: TaskFilters) => ["tasks", "list", filters] as const,
  projects: ["projects"] as const,
  tags: ["tags"] as const,
};

export function useTasks(filters: TaskFilters) {
  return useInfiniteQuery({
    queryKey: keys.list(filters),
    queryFn: ({ pageParam }) => api.listTasks(filters, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export const useProjects = () => useQuery({ queryKey: keys.projects, queryFn: api.listProjects });
export const useTags = () => useQuery({ queryKey: keys.tags, queryFn: api.listTags });

/** Apply a change to every cached task list, so the screen updates before the server answers. */
function patchCachedTasks(
  client: ReturnType<typeof useQueryClient>,
  change: (task: Task) => Task | null,
) {
  client.setQueriesData<TaskPages>(
    { queryKey: keys.tasks },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.flatMap((task) => {
            const next = change(task);
            return next ? [next] : [];
          }),
        })),
      },
  );
}

export function useCreateTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTask) => api.createTask(input),
    onSettled: () => client.invalidateQueries({ queryKey: keys.tasks }),
  });
}

export function useUpdateTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: UpdateTask }) =>
      api.updateTask(id, changes),
    onMutate: async ({ id, changes }) => {
      await client.cancelQueries({ queryKey: keys.tasks });
      const snapshot = client.getQueriesData<TaskPages>({ queryKey: keys.tasks });
      patchCachedTasks(client, (task) =>
        task.id === id
          ? {
              ...task,
              ...(changes.status ? { status: changes.status } : {}),
              ...(changes.title ? { title: changes.title } : {}),
            }
          : task,
      );
      return { snapshot };
    },
    onError: (_error, _vars, context) => {
      for (const [key, data] of context?.snapshot ?? []) client.setQueryData(key, data);
    },
    onSettled: () => client.invalidateQueries({ queryKey: keys.tasks }),
  });
}

/**
 * Delete with undo. The task disappears at once; the real DELETE is sent only after the undo
 * window passes. If the page closes first, nothing was deleted, which is the safe way to fail.
 */
export function useDeleteTask() {
  const client = useQueryClient();
  return {
    remove(task: Task, { onUndoWindow }: { onUndoWindow: (undo: () => void) => void }) {
      const snapshot = client.getQueriesData<TaskPages>({ queryKey: keys.tasks });
      patchCachedTasks(client, (t) => (t.id === task.id ? null : t));
      let undone = false;
      const timer = setTimeout(() => {
        if (undone) return;
        void api
          .deleteTask(task.id)
          .finally(() => client.invalidateQueries({ queryKey: keys.tasks }));
      }, 5000);
      onUndoWindow(() => {
        undone = true;
        clearTimeout(timer);
        for (const [key, data] of snapshot) client.setQueryData(key, data);
      });
    },
  };
}
