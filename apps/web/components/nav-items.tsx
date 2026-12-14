import { CalendarIcon, CheckIcon, InboxIcon, SettingsIcon, SunIcon } from "@starter/ui";
import type { NavItem } from "@starter/ui";

/** The four main views: the sidebar and the phone's bottom bar. */
export const VIEWS: NavItem[] = [
  { href: "/", label: "Today", icon: <SunIcon /> },
  { href: "/upcoming", label: "Upcoming", icon: <CalendarIcon /> },
  { href: "/all", label: "All", icon: <InboxIcon /> },
  { href: "/done", label: "Done", icon: <CheckIcon /> },
];

/** Sidebar only. */
export const SECONDARY: NavItem[] = [
  { href: "/settings", label: "Settings", icon: <SettingsIcon /> },
];
