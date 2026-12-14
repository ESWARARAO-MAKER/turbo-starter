"use client";

import { AppShell as Shell } from "@starter/ui";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useShortcuts } from "../lib/use-shortcuts";
import { renderLink } from "./nav-link";
import { SECONDARY, VIEWS } from "./nav-items";
import { ProjectsAndTags } from "./sidebar-extra";

/** This app's frame: the shared shell, with this app's links, sidebar sections and keyboard shortcuts. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useShortcuts();
  return (
    <Shell
      appName="Todo"
      items={VIEWS}
      secondaryItems={SECONDARY}
      sidebarExtra={(onNavigate) => <ProjectsAndTags {...(onNavigate ? { onNavigate } : {})} />}
      currentPath={pathname}
      renderLink={renderLink}
    >
      {children}
    </Shell>
  );
}
