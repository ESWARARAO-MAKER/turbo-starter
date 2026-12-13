"use client";

import { NavLink, VIEWS } from "./nav-links";

/** Used in the desktop sidebar and in the phone slide-over menu. */
export function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Sidebar" className="flex flex-col gap-1">
      {VIEWS.map((view) => (
        <NavLink key={view.href} {...view} {...(onNavigate ? { onNavigate } : {})} />
      ))}
    </nav>
  );
}
