import { HomeIcon, SettingsIcon } from "@starter/ui";
import type { NavItem } from "@starter/ui";

/** The main places in the app. Add your own here; they appear in the sidebar and the phone bottom bar. */
export const VIEWS: NavItem[] = [
  { href: "/", label: "Home", icon: <HomeIcon /> },
  { href: "/settings", label: "Settings", icon: <SettingsIcon /> },
];
