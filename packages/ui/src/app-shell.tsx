"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { IconButton } from "./button";
import { Dialog } from "./dialog";
import { CloseIcon, MenuIcon } from "./icons";
import { BottomNav, SideNav } from "./nav";
import type { NavItem, RenderLink } from "./nav";

interface AppShellProps {
  appName: string;
  /** The main places. Shown in the sidebar and in the phone's bottom bar. */
  items: NavItem[];
  /** Sidebar only, after everything else (for example Settings). */
  secondaryItems?: NavItem[];
  /** Extra sidebar content between the main items and the secondary ones. Receives a function that closes the phone menu. */
  sidebarExtra?: (onNavigate?: () => void) => ReactNode;
  currentPath: string;
  renderLink: RenderLink;
  children: ReactNode;
}

/**
 * The frame around every screen: a sidebar on desktop; on phones a top bar with a slide-over menu
 * and a bottom bar. Has a "skip to content" link for keyboard users.
 */
export function AppShell({
  appName,
  items,
  secondaryItems,
  sidebarExtra,
  currentPath,
  renderLink,
  children,
}: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const nav = (onNavigate?: () => void) => (
    <SideNav
      items={items}
      {...(secondaryItems ? { secondaryItems } : {})}
      extra={sidebarExtra?.(onNavigate)}
      currentPath={currentPath}
      renderLink={renderLink}
      {...(onNavigate ? { onNavigate } : {})}
    />
  );

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16rem_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <aside className="hidden border-r border-border bg-surface p-4 lg:block">
        <p className="mb-6 px-3 text-lg font-semibold">{appName}</p>
        {nav()}
      </aside>

      <div className="flex items-center justify-between border-b border-border bg-surface px-2 lg:hidden">
        <IconButton label="Open menu" onClick={() => setMenuOpen(true)}>
          <MenuIcon />
        </IconButton>
        <p className="font-semibold">{appName}</p>
        <span className="size-11" aria-hidden />
      </div>

      <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} label="Menu" variant="drawer">
        <div className="mb-4 flex items-center justify-between">
          <p className="px-3 text-lg font-semibold">{appName}</p>
          <IconButton label="Close menu" onClick={() => setMenuOpen(false)}>
            <CloseIcon />
          </IconButton>
        </div>
        {nav(() => setMenuOpen(false))}
      </Dialog>

      <main id="main" className="min-w-0 px-4 pb-48 pt-6 lg:px-10 lg:pb-12">
        <div className="mx-auto w-full max-w-2xl">{children}</div>
      </main>
      <BottomNav items={items} currentPath={currentPath} renderLink={renderLink} />
    </div>
  );
}
