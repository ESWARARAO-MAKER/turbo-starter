"use client";

import { Button, Dialog, Field, Select, Textarea, TextInput } from "@starter/ui";
import type { Task, UpdateTask } from "@starter/shared";
import { useEffect, useState } from "react";
import { useProjects, useTags, useUpdateTask } from "../lib/queries";
import { useDeleteWithUndo } from "../lib/use-delete-with-undo";

/** The full edit form in a dialog: focus is trapped inside, Escape closes it, focus returns to the row. */
export function TaskDialog({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const projects = useProjects();
  const tags = useTags();
  const update = useUpdateTask();
  const remove = useDeleteWithUndo();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setError(null), [task]);

  return (
    <Dialog open={task !== null} onClose={onClose} label="Edit task">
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
              { onSuccess: onClose, onError: (e) => setError(e.message) },
            );
          }}
        >
          <Field label="Title">
            {(c) => (
              <TextInput name="title" defaultValue={task.title} required maxLength={200} {...c} />
            )}
          </Field>
          <Field label="Notes">
            {(c) => <Textarea name="notes" defaultValue={task.notes} {...c} />}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Due date">
              {(c) => (
                <TextInput type="date" name="dueDate" defaultValue={task.dueDate ?? ""} {...c} />
              )}
            </Field>
            <Field label="Priority">
              {(c) => (
                <Select name="priority" defaultValue={task.priority} {...c}>
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                </Select>
              )}
            </Field>
          </div>
          <Field label="Project">
            {(c) => (
              <Select name="projectId" defaultValue={task.projectId ?? ""} {...c}>
                <option value="">No project</option>
                {(projects.data ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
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
                onClose();
                remove(task);
              }}
            >
              Delete
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={update.isPending}>
                Save
              </Button>
            </div>
          </div>
        </form>
      )}
    </Dialog>
  );
}
