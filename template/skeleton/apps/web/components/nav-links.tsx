"use client";

import { HomeIcon, SettingsIcon, cn } from "@starter/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The main places in the app. Add your own here; they appear in the sidebar and the phone bottom bar. */
export const VIEWS: Array<{ href: string; label: string; icon: ReactNode }> = [
  { href: "/", label: "Home", icon: <HomeIcon /> },
  { href: "/settings", label: "Settings", icon: <SettingsIcon /> },
];

export function useActive(href: string): boolean {
  const pathname = usePathname();
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLink({
  href,
  label,
  icon,
  onNavigate,
}: {
  href: string;
  label: string;
  icon?: ReactNode;
  onNavigate?: () => void;
}) {
  const active = useActive(href);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
        active ? "bg-surface-2 text-text" : "text-muted hover:bg-surface-2 hover:text-text",
      )}
    >
      {icon}
      <span className="truncate">{label}</span>
    </Link>
  );
}

/** The main views as a bottom bar on phones. */
export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid h-16 border-t border-border bg-surface lg:hidden"
      style={{ gridTemplateColumns: `repeat(${VIEWS.length}, minmax(0, 1fr))` }}
    >
      {VIEWS.map((view) => (
        <BottomItem key={view.href} {...view} />
      ))}
    </nav>
  );
}

function BottomItem({ href, label, icon }: { href: string; label: string; icon: ReactNode }) {
  const active = useActive(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-1 text-xs font-medium focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent",
        active ? "text-accent" : "text-muted",
      )}
    >
      {icon}
      {label}
    </Link>
  );
}
