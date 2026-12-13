"use client";

import { CloseIcon, IconButton, MenuIcon } from "@starter/ui";
import { useRef } from "react";
import type { ReactNode } from "react";
import { useShortcuts } from "../lib/use-shortcuts";
import { BottomNav } from "./nav-links";
import { SideNav } from "./side-nav";

export function AppShell({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDialogElement>(null);
  useShortcuts();

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16rem_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <aside className="hidden border-r border-border bg-surface p-4 lg:block">
        <p className="mb-6 px-3 text-lg font-semibold">Todo</p>
        <SideNav />
      </aside>

      <div className="flex items-center justify-between border-b border-border bg-surface px-2 lg:hidden">
        <IconButton label="Open menu" onClick={() => menu.current?.showModal()}>
          <MenuIcon />
        </IconButton>
        <p className="font-semibold">Todo</p>
        <span className="size-11" aria-hidden />
      </div>

      <dialog
        ref={menu}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto bg-surface p-4 text-text backdrop:bg-black/50"
        onClick={(event) => event.target === menu.current && menu.current?.close()}
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="px-3 text-lg font-semibold">Todo</p>
          <IconButton label="Close menu" onClick={() => menu.current?.close()}>
            <CloseIcon />
          </IconButton>
        </div>
        <SideNav onNavigate={() => menu.current?.close()} />
      </dialog>

      <main id="main" className="min-w-0 px-4 pb-48 pt-6 lg:px-10 lg:pb-12">
        <div className="mx-auto w-full max-w-2xl">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
