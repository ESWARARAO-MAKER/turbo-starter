"use client";

import type { Task } from "@starter/shared";
import { useDeleteTask } from "./queries";
import { useToasts } from "./toasts";

/** Remove a task now, offer Undo for five seconds, then delete for real. */
export function useDeleteWithUndo() {
  const deleter = useDeleteTask();
  const toasts = useToasts();
  return (task: Task) =>
    deleter.remove(task, {
      onUndoWindow: (undo) => {
        toasts.show(
          `Deleted "${task.title.length > 30 ? `${task.title.slice(0, 30)}…` : task.title}"`,
          { actionLabel: "Undo", onAction: undo },
        );
      },
    });
}
