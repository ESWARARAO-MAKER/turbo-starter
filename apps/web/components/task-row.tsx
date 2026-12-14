"use client";

import { Badge, Checkbox, IconButton, TrashIcon, cn } from "@starter/ui";
import type { Task } from "@starter/shared";
import { dueLabel, todayString } from "../lib/dates";
import { useUpdateTask } from "../lib/queries";
import { useDeleteWithUndo } from "../lib/use-delete-with-undo";

export function TaskRow({ task, onOpen }: { task: Task; onOpen: (task: Task) => void }) {
  const update = useUpdateTask();
  const remove = useDeleteWithUndo();
  const done = task.status === "done";
  const due = task.dueDate ? dueLabel(task.dueDate, todayString()) : null;

  return (
    <li
      data-task-row
      className="flex items-center gap-1 rounded-card border border-border bg-surface pr-1"
    >
      <Checkbox
        checked={done}
        label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
        onChange={(checked) =>
          update.mutate({ id: task.id, changes: { status: checked ? "done" : "open" } })
        }
      />
      <button
        type="button"
        data-task-title
        onClick={() => onOpen(task)}
        className="min-h-11 min-w-0 flex-1 rounded-lg py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
      >
        <span className={cn("block truncate text-base", done && "text-muted line-through")}>
          {task.title}
        </span>
        {(due || task.priority !== "normal" || task.tags.length > 0) && (
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {due && !done && (
              <span
                className={cn(
                  due.tone === "overdue"
                    ? "text-danger"
                    : due.tone === "today"
                      ? "text-success"
                      : "text-muted",
                )}
              >
                {due.text}
              </span>
            )}
            {task.priority !== "normal" && (
              <Badge tone={task.priority === "high" ? "danger" : "neutral"}>
                {task.priority === "high" ? "High priority" : "Low priority"}
              </Badge>
            )}
            {task.tags.map((tag) => (
              <Badge key={tag.id}># {tag.name}</Badge>
            ))}
          </span>
        )}
      </button>
      <IconButton label={`Delete "${task.title}"`} onClick={() => remove(task)}>
        <TrashIcon />
      </IconButton>
    </li>
  );
}
