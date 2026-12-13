"use client";

import { IconButton, PlusIcon, TextInput } from "@starter/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../lib/api";
import { keys, useProjects, useTags } from "../lib/queries";
import { useToasts } from "../lib/toasts";
import { NavLink, VIEWS } from "./nav-links";

function AddName({ label, onAdd }: { label: string; onAdd: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");
  return (
    <form
      className="flex items-center gap-1 px-1"
      onSubmit={async (event) => {
        event.preventDefault();
        const value = name.trim();
        if (!value) return;
        await onAdd(value);
        setName("");
      }}
    >
      <TextInput
        aria-label={label}
        placeholder={label}
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={80}
        className="min-h-10 text-sm"
      />
      <IconButton label={`Add ${label.toLowerCase()}`} type="submit">
        <PlusIcon />
      </IconButton>
    </form>
  );
}

/** Used in the desktop sidebar and in the phone slide-over menu. */
export function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const client = useQueryClient();
  const toasts = useToasts();
  const projects = useProjects();
  const tags = useTags();

  const add = (kind: "project" | "tag") => async (name: string) => {
    try {
      await (kind === "project" ? api.createProject(name) : api.createTag(name));
      await client.invalidateQueries({ queryKey: kind === "project" ? keys.projects : keys.tags });
    } catch (error) {
      toasts.show(error instanceof Error ? error.message : "Could not save");
    }
  };

  return (
    <nav aria-label="Sidebar" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        {VIEWS.map((view) => (
          <NavLink key={view.href} {...view} {...(onNavigate ? { onNavigate } : {})} />
        ))}
      </div>
      <section aria-labelledby="projects-heading" className="flex flex-col gap-1">
        <h2
          id="projects-heading"
          className="px-3 text-xs font-semibold uppercase tracking-wide text-muted"
        >
          Projects
        </h2>
        {(projects.data ?? [])
          .filter((p) => !p.archived)
          .map((p) => (
            <NavLink
              key={p.id}
              href={`/projects/${p.id}`}
              label={p.name}
              {...(onNavigate ? { onNavigate } : {})}
            />
          ))}
        <AddName label="New project" onAdd={add("project")} />
      </section>
      <section aria-labelledby="tags-heading" className="flex flex-col gap-1">
        <h2
          id="tags-heading"
          className="px-3 text-xs font-semibold uppercase tracking-wide text-muted"
        >
          Tags
        </h2>
        {(tags.data ?? []).map((t) => (
          <NavLink
            key={t.id}
            href={`/tags/${t.id}`}
            label={`# ${t.name}`}
            {...(onNavigate ? { onNavigate } : {})}
          />
        ))}
        <AddName label="New tag" onAdd={add("tag")} />
      </section>
      <NavLink href="/settings" label="Settings" {...(onNavigate ? { onNavigate } : {})} />
    </nav>
  );
}
