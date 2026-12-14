"use client";

import { cn } from "@starter/ui";
import Link from "next/link";
import { useTheme } from "../lib/theme";
import type { ThemeChoice } from "../lib/theme";

const THEMES: Array<{ value: ThemeChoice; label: string }> = [
  { value: "system", label: "Match my device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const SHORTCUTS: Array<[string, string]> = [
  ["n", "New task"],
  ["/", "Search"],
  ["1 – 4", "Today, Upcoming, All, Done"],
  ["j / k", "Next / previous task"],
  ["x", "Complete the focused task"],
  ["Esc", "Close a dialog"],
];

export function SettingsScreen() {
  const { choice, setChoice } = useTheme();
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <section aria-labelledby="theme-heading">
        <h2 id="theme-heading" className="mb-2 font-medium">
          Theme
        </h2>
        <div role="radiogroup" aria-labelledby="theme-heading" className="flex flex-wrap gap-2">
          {THEMES.map((theme) => (
            <button
              key={theme.value}
              type="button"
              role="radio"
              aria-checked={choice === theme.value}
              onClick={() => setChoice(theme.value)}
              className={cn(
                "min-h-11 rounded-lg border px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                choice === theme.value ? "border-accent bg-surface-2 font-medium" : "border-border",
              )}
            >
              {theme.label}
            </button>
          ))}
        </div>
      </section>
      <section aria-labelledby="keys-heading">
        <h2 id="keys-heading" className="mb-2 font-medium">
          Keyboard shortcuts
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {SHORTCUTS.map(([key, what]) => (
            <div key={key} className="contents">
              <dt>
                <kbd className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono">
                  {key}
                </kbd>
              </dt>
              <dd className="text-muted">{what}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="design-heading">
        <h2 id="design-heading" className="mb-2 font-medium">
          For developers
        </h2>
        <Link
          href="/design"
          className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Component gallery
        </Link>
      </section>
    </div>
  );
}
