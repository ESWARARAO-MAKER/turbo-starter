"use client";

import {
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  PlusIcon,
  Select,
  Skeleton,
  Spinner,
  Textarea,
  TextInput,
  TrashIcon,
  cn,
} from "@starter/ui";
import { useState } from "react";
import type { ReactNode } from "react";
import { useTheme } from "../lib/theme";
import type { ThemeChoice } from "../lib/theme";
import { useToasts } from "../lib/toasts";

const COLOURS = [
  "bg",
  "surface",
  "surface-2",
  "text",
  "muted",
  "border",
  "accent",
  "danger",
  "success",
  "warning",
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Every component in `@starter/ui`, with its states. Add a new component here when you add it
 * to the package: a part that is not on this page is easy to forget and hard to check.
 */
export function DesignScreen() {
  const { choice, setChoice } = useTheme();
  const toasts = useToasts();
  const [checked, setChecked] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-2xl font-semibold">Components</h1>
        <p className="mt-1 text-sm text-muted">
          Everything in the UI package, in the current theme. Switch the theme to check both.
        </p>
        <div role="radiogroup" aria-label="Theme" className="mt-3 flex flex-wrap gap-2">
          {(["system", "light", "dark"] as ThemeChoice[]).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={choice === value}
              onClick={() => setChoice(value)}
              className={cn(
                "min-h-11 rounded-lg border px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                choice === value ? "border-accent bg-surface-2 font-medium" : "border-border",
              )}
            >
              {value === "system" ? "Match my device" : value === "light" ? "Light" : "Dark"}
            </button>
          ))}
        </div>
      </div>

      <Section id="colours" title="Colours">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {COLOURS.map((name) => (
            <li key={name} className="flex flex-col gap-1">
              <span
                aria-hidden
                className="h-10 rounded-lg border border-border"
                style={{ background: `var(--${name})` }}
              />
              <code className="text-xs text-muted">{name}</code>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="type" title="Type">
        <p className="text-2xl font-semibold">Heading, 24 px semibold</p>
        <p className="text-base">Body text, 16 px. The quick brown fox jumps over the lazy dog.</p>
        <p className="text-sm text-muted">Small muted text, 14 px, for hints and details.</p>
      </Section>

      <Section id="buttons" title="Buttons">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Primary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <IconButton label="Add item">
            <PlusIcon />
          </IconButton>
          <IconButton label="Delete item">
            <TrashIcon />
          </IconButton>
        </div>
      </Section>

      <Section id="fields" title="Form fields">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Text input" hint="A hint under the field">
            {(c) => <TextInput placeholder="Type here" {...c} />}
          </Field>
          <Field label="Field with an error" error="This value is not allowed">
            {(c) => <TextInput defaultValue="bad value" {...c} />}
          </Field>
          <Field label="Select">
            {(c) => (
              <Select defaultValue="normal" {...c}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </Select>
            )}
          </Field>
          <Field label="Disabled input">
            {(c) => <TextInput disabled defaultValue="Cannot edit" {...c} />}
          </Field>
          <div className="sm:col-span-2">
            <Field label="Textarea">{(c) => <Textarea placeholder="Longer text" {...c} />}</Field>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Checkbox checked={checked} onChange={setChecked} label="Example checkbox" />
          <span className="text-sm">{checked ? "Checked" : "Not checked"}</span>
        </div>
      </Section>

      <Section id="display" title="Display">
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="success">Success</Badge>
          <Badge tone="warning">Warning</Badge>
          <Badge tone="danger">Danger</Badge>
        </div>
        <Card>A card: a bordered surface for grouped content.</Card>
        <div className="flex flex-wrap items-center gap-4">
          <Spinner />
        </div>
        <ul aria-label="Loading example" className="flex flex-col gap-2">
          <li>
            <Skeleton className="h-10" />
          </li>
          <li>
            <Skeleton className="h-10" />
          </li>
        </ul>
        <EmptyState
          title="Nothing here yet"
          description="Say what is missing and what to do next."
          action={<Button>Add the first one</Button>}
        />
      </Section>

      <Section id="overlays" title="Dialog and toast">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setDialogOpen(true)}>Open dialog</Button>
          <Button
            variant="ghost"
            onClick={() => toasts.show("Saved", { actionLabel: "Undo", onAction: () => {} })}
          >
            Show toast
          </Button>
        </div>
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} label="Example dialog">
          <div className="flex flex-col gap-4 p-4">
            <h3 className="text-lg font-semibold">Example dialog</h3>
            <p className="text-sm text-muted">
              Focus stays inside. Escape or Close returns it to the button that opened it.
            </p>
            <div className="flex justify-end">
              <Button onClick={() => setDialogOpen(false)}>Close</Button>
            </div>
          </div>
        </Dialog>
      </Section>
    </div>
  );
}
