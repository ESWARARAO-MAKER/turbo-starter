"use client";

import { Button, PlusIcon, TextInput } from "@starter/ui";
import { useState } from "react";
import { todayString } from "../lib/dates";
import { useCreateTask } from "../lib/queries";
import { useToasts } from "../lib/toasts";
import type { TaskFilters } from "../lib/api";

/** One input, Enter to save. New tasks inherit where you are: due today on Today, in the project you are viewing, with the tag you are viewing. */
export function QuickAdd({ filters }: { filters: TaskFilters }) {
  const [title, setTitle] = useState("");
  const create = useCreateTask();
  const toasts = useToasts();

  return (
    <form
      className="fixed inset-x-0 bottom-16 z-20 flex gap-2 border-t border-border bg-surface p-3 lg:static lg:mb-4 lg:border-0 lg:bg-transparent lg:p-0"
      onSubmit={(event) => {
        event.preventDefault();
        const value = title.trim();
        if (!value) return;
        create.mutate(
          {
            title: value,
            ...(filters.view === "today" ? { dueDate: todayString() } : {}),
            ...(filters.project ? { projectId: filters.project } : {}),
            ...(filters.tag ? { tagIds: [filters.tag] } : {}),
          },
          { onError: (error) => toasts.show(error.message) },
        );
        setTitle("");
      }}
    >
      <TextInput
        data-quick-add
        aria-label="New task"
        placeholder="Add a task…  (press n)"
        value={title}
        maxLength={200}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Button type="submit" aria-label="Add task" className="px-3 lg:px-4">
        <PlusIcon />
        <span className="hidden lg:inline">Add</span>
      </Button>
    </form>
  );
}
