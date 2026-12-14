import { Fragment } from "react";
import type { ReactNode } from "react";
import { cn } from "./cn";

export interface NavItem {
  href: string;
  label: string;
  icon?: ReactNode;
}

/** Lets the app supply its own link (for example Next.js's), so this package does not depend on a router. */
export type RenderLink = (props: {
  href: string;
  className: string;
  children: ReactNode;
  onClick?: () => void;
  "aria-current"?: "page";
}) => ReactNode;

/** "/" matches only itself; any other link is active on its own page and on pages below it. */
export function isActive(href: string, currentPath: string): boolean {
  return href === "/"
    ? currentPath === "/"
    : currentPath === href || currentPath.startsWith(`${href}/`);
}

interface NavLinkProps extends NavItem {
  active: boolean;
  renderLink: RenderLink;
  onNavigate?: () => void;
}

export function NavLink({ href, label, icon, active, renderLink, onNavigate }: NavLinkProps) {
  return renderLink({
    href,
    ...(onNavigate ? { onClick: onNavigate } : {}),
    ...(active ? { "aria-current": "page" as const } : {}),
    className: cn(
      "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
      active ? "bg-surface-2 text-text" : "text-muted hover:bg-surface-2 hover:text-text",
    ),
    children: (
      <>
        {icon}
        <span className="truncate">{label}</span>
      </>
    ),
  });
}

interface NavProps {
  items: NavItem[];
  /** Placed after the main items, for example sections of project links. */
  extra?: ReactNode;
  /** Shown last, for example Settings. */
  secondaryItems?: NavItem[];
  currentPath: string;
  renderLink: RenderLink;
  onNavigate?: () => void;
}

/** The sidebar list. Used on desktop and inside the phone menu. */
export function SideNav({
  items,
  extra,
  secondaryItems = [],
  currentPath,
  renderLink,
  onNavigate,
}: NavProps) {
  const link = (item: NavItem) => (
    <NavLink
      key={item.href}
      {...item}
      active={isActive(item.href, currentPath)}
      renderLink={renderLink}
      {...(onNavigate ? { onNavigate } : {})}
    />
  );
  return (
    <nav aria-label="Sidebar" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">{items.map(link)}</div>
      {extra}
      {secondaryItems.length > 0 && (
        <div className="flex flex-col gap-1">{secondaryItems.map(link)}</div>
      )}
    </nav>
  );
}

/** The main items as a bar at the bottom of a phone screen. */
export function BottomNav({
  items,
  currentPath,
  renderLink,
}: Pick<NavProps, "items" | "currentPath" | "renderLink">) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid h-16 border-t border-border bg-surface lg:hidden"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => {
        const active = isActive(item.href, currentPath);
        return (
          <Fragment key={item.href}>
            {renderLink({
              href: item.href,
              ...(active ? { "aria-current": "page" as const } : {}),
              className: cn(
                "flex flex-col items-center justify-center gap-1 text-xs font-medium focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent",
                active ? "text-accent" : "text-muted",
              ),
              children: (
                <>
                  {item.icon}
                  {item.label}
                </>
              ),
            })}
          </Fragment>
        );
      })}
    </nav>
  );
}
