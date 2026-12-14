"use client";

import { Button, Card, EmptyState, SearchIcon, Skeleton, TextInput } from "@starter/ui";
import type { Task } from "@starter/shared";
import { useEffect, useState } from "react";
import type { TaskFilters } from "../lib/api";
import { useProjects, useTags, useTasks } from "../lib/queries";
import { QuickAdd } from "./quick-add";
import { TaskDialog } from "./task-dialog";
import { TaskRow } from "./task-row";

interface Props {
  title: string;
  filters: TaskFilters;
  titleFrom?: { kind: "project" | "tag"; id: string };
}

const EMPTY: Record<string, string> = {
  today: "Nothing due today. Add a task, or enjoy the quiet.",
  upcoming: "Nothing scheduled ahead.",
  all: "No tasks yet. Add your first one above.",
  done: "Nothing completed yet.",
};

export function TaskScreen({ title, filters, titleFrom }: Props) {
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Task | null>(null);
  const projects = useProjects();
  const tags = useTags();

  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const query = useTasks({ ...filters, ...(q ? { q } : {}) });
  const tasks = query.data?.pages.flatMap((page) => page.items) ?? [];

  const heading =
    titleFrom?.kind === "project"
      ? (projects.data?.find((p) => p.id === titleFrom.id)?.name ?? title)
      : titleFrom?.kind === "tag"
        ? `# ${tags.data?.find((t) => t.id === titleFrom.id)?.name ?? ""}`
        : title;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">{heading}</h1>
      <div className="relative mb-4">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <TextInput
          data-search
          type="search"
          aria-label="Search tasks"
          placeholder="Search…  (press /)"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="pl-10"
        />
      </div>
      <QuickAdd filters={filters} />

      {query.isPending && (
        <ul aria-label="Loading tasks" className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <li key={i}>
              <Skeleton className="h-14" />
            </li>
          ))}
        </ul>
      )}
      {query.isError && (
        <Card role="alert">
          <p className="mb-3 text-danger">{query.error.message}</p>
          <Button onClick={() => void query.refetch()}>Try again</Button>
        </Card>
      )}
      {query.isSuccess && tasks.length === 0 && (
        <EmptyState
          title={
            q ? `No tasks match "${q}".` : (EMPTY[filters.view ?? "all"] ?? EMPTY["all"] ?? "")
          }
        />
      )}
      {tasks.length > 0 && (
        <ul className="flex flex-col gap-2">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} onOpen={setOpen} />
          ))}
        </ul>
      )}
      {query.hasNextPage && (
        <div className="mt-4 flex justify-center">
          <Button
            variant="ghost"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
          >
            {query.isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
      <TaskDialog task={open} onClose={() => setOpen(null)} />
    </div>
  );
}
