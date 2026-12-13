"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const ROUTES: Record<string, string> = { "1": "/", "2": "/upcoming", "3": "/all", "4": "/done" };

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

/**
 * Keyboard shortcuts, active only when you are not typing in a field:
 *  n  new task      /  search      1-4  switch view
 *  j / k  next / previous task      x  complete the focused task
 */
export function useShortcuts() {
  const router = useRouter();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      if (document.querySelector("dialog[open]")) return;

      const focusTarget = (selector: string) => {
        const el = document.querySelector<HTMLElement>(selector);
        if (el) {
          event.preventDefault();
          el.focus();
        }
      };

      if (event.key === "n") return focusTarget("[data-quick-add]");
      if (event.key === "/") return focusTarget("[data-search]");
      const route = ROUTES[event.key];
      if (route) return router.push(route);

      if (event.key === "j" || event.key === "k") {
        const rows = [...document.querySelectorAll<HTMLElement>("[data-task-title]")];
        if (rows.length === 0) return;
        event.preventDefault();
        const index = rows.indexOf(document.activeElement as HTMLElement);
        const next =
          event.key === "j" ? Math.min(index + 1, rows.length - 1) : Math.max(index - 1, 0);
        rows[index === -1 ? 0 : next]?.focus();
        return;
      }
      if (event.key === "x") {
        const row = (document.activeElement as HTMLElement | null)?.closest("[data-task-row]");
        const box = row?.querySelector<HTMLElement>('[role="checkbox"]');
        if (box) {
          event.preventDefault();
          box.click();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router]);
}
