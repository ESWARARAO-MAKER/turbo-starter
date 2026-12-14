"use client";

import { NavLink, isActive } from "@starter/ui";
import type { NavItem, RenderLink } from "@starter/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** The one place that hands Next.js's `Link` to the UI package. */
export const renderLink: RenderLink = ({ children, ...props }) => (
  <Link {...props}>{children}</Link>
);

/** A sidebar link that knows whether its page is the current one. */
export function AppNavLink({ onNavigate, ...item }: NavItem & { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <NavLink
      {...item}
      active={isActive(item.href, pathname)}
      renderLink={renderLink}
      {...(onNavigate ? { onNavigate } : {})}
    />
  );
}
