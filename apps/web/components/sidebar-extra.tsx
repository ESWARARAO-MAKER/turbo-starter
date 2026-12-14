"use client";

import { IconButton, PlusIcon, TextInput } from "@starter/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../lib/api";
import { keys, useProjects, useTags } from "../lib/queries";
import { useToasts } from "../lib/toasts";
import { AppNavLink } from "./nav-link";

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

const sectionHeading = "px-3 text-xs font-semibold uppercase tracking-wide text-muted";

/** The todo app's own sidebar sections. */
export function ProjectsAndTags({ onNavigate }: { onNavigate?: () => void }) {
  const client = useQueryClient();
  const toasts = useToasts();
  const projects = useProjects();
  const tags = useTags();
  const nav = onNavigate ? { onNavigate } : {};

  const add = (kind: "project" | "tag") => async (name: string) => {
    try {
      await (kind === "project" ? api.createProject(name) : api.createTag(name));
      await client.invalidateQueries({ queryKey: kind === "project" ? keys.projects : keys.tags });
    } catch (error) {
      toasts.show(error instanceof Error ? error.message : "Could not save");
    }
  };

  return (
    <>
      <section aria-labelledby="projects-heading" className="flex flex-col gap-1">
        <h2 id="projects-heading" className={sectionHeading}>
          Projects
        </h2>
        {(projects.data ?? [])
          .filter((p) => !p.archived)
          .map((p) => (
            <AppNavLink key={p.id} href={`/projects/${p.id}`} label={p.name} {...nav} />
          ))}
        <AddName label="New project" onAdd={add("project")} />
      </section>
      <section aria-labelledby="tags-heading" className="flex flex-col gap-1">
        <h2 id="tags-heading" className={sectionHeading}>
          Tags
        </h2>
        {(tags.data ?? []).map((t) => (
          <AppNavLink key={t.id} href={`/tags/${t.id}`} label={`# ${t.name}`} {...nav} />
        ))}
        <AddName label="New tag" onAdd={add("tag")} />
      </section>
    </>
  );
}
