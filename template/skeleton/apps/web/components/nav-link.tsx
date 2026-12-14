"use client";

import type { RenderLink } from "@starter/ui";
import Link from "next/link";

/** The one place that hands Next.js's `Link` to the UI package, which has no router of its own. */
export const renderLink: RenderLink = ({ children, ...props }) => (
  <Link {...props}>{children}</Link>
);
