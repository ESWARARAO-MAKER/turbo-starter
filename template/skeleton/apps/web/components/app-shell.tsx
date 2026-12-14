"use client";

import { AppShell as Shell } from "@starter/ui";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { renderLink } from "./nav-link";
import { VIEWS } from "./nav-items";

/** This app's frame: the shared shell, with this app's name and links. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <Shell
      appName="APP_NAME_PLACEHOLDER"
      items={VIEWS}
      currentPath={pathname}
      renderLink={renderLink}
    >
      {children}
    </Shell>
  );
}
