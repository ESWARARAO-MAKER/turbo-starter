"use client";

import { Button, TextInput } from "@starter/ui";
import type { Task, UpdateTask } from "@starter/shared";
import { useEffect, useRef, useState } from "react";
import { useProjects, useTags, useUpdateTask } from "../lib/queries";
import { useDeleteWithUndo } from "../lib/use-delete-with-undo";

const FIELD =
  "min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

/** Full edit form in a native dialog: focus is trapped inside and Escape closes it. */
export function TaskDialog({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const projects = useProjects();
  const tags = useTags();
  const update = useUpdateTask();
  const remove = useDeleteWithUndo();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (task && !dialog.open) dialog.showModal();
    if (!task && dialog.open) dialog.close();
    setError(null);
  }, [task]);

  return (
    <dialog
      ref={ref}
      aria-label="Edit task"
      onClose={onClose}
      onClick={(event) => event.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(32rem,calc(100vw-1.5rem))] rounded-card border border-border bg-surface p-0 text-text backdrop:bg-black/50"
    >
      {task && (
        <form
          key={task.id}
          className="flex flex-col gap-4 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const changes: UpdateTask = {
              title: String(data.get("title") ?? ""),
              notes: String(data.get("notes") ?? ""),
              dueDate: String(data.get("dueDate") ?? "") || null,
              priority: data.get("priority") as Task["priority"],
              projectId: String(data.get("projectId") ?? "") || null,
              tagIds: data.getAll("tagIds").map(String),
            };
            update.mutate(
              { id: task.id, changes },
              {
                onSuccess: () => ref.current?.close(),
                onError: (e) => setError(e.message),
              },
            );
          }}
        >
          <label className="flex flex-col gap-1 text-sm font-medium">
            Title
            <TextInput name="title" defaultValue={task.title} required maxLength={200} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Notes
            <textarea name="notes" defaultValue={task.notes} rows={4} className={`${FIELD} py-2`} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm font-medium">
              Due date
              <input
                type="date"
                name="dueDate"
                defaultValue={task.dueDate ?? ""}
                className={FIELD}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Priority
              <select name="priority" defaultValue={task.priority} className={FIELD}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Project
            <select name="projectId" defaultValue={task.projectId ?? ""} className={FIELD}>
              <option value="">No project</option>
              {(projects.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          {(tags.data ?? []).length > 0 && (
            <fieldset className="flex flex-wrap gap-2">
              <legend className="mb-1 text-sm font-medium">Tags</legend>
              {(tags.data ?? []).map((tag) => (
                <label
                  key={tag.id}
                  className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm"
                >
                  <input
                    type="checkbox"
                    name="tagIds"
                    value={tag.id}
                    defaultChecked={task.tags.some((t) => t.id === tag.id)}
                    className="size-4 accent-[var(--accent)]"
                  />
                  {tag.name}
                </label>
              ))}
            </fieldset>
          )}
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="danger"
              onClick={() => {
                ref.current?.close();
                remove(task);
              }}
            >
              Delete
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => ref.current?.close()}>
                Cancel
              </Button>
              <Button type="submit" disabled={update.isPending}>
                Save
              </Button>
            </div>
          </div>
        </form>
      )}
    </dialog>
  );
}
