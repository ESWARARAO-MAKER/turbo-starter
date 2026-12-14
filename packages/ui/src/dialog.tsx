"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { cn } from "./cn";

interface DialogProps {
  open: boolean;
  /** Called after the dialog closes by any route: Escape, a click outside, or `open` becoming false. */
  onClose: () => void;
  /** The name screen readers announce. */
  label: string;
  /** "panel" is centred; "drawer" slides in from the left (the phone menu). */
  variant?: "panel" | "drawer";
  className?: string;
  children: ReactNode;
}

const variants = {
  panel:
    "m-auto w-[min(32rem,calc(100vw-1.5rem))] rounded-card border border-border bg-surface p-0 text-text backdrop:bg-black/50",
  drawer:
    "m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto bg-surface p-4 text-text backdrop:bg-black/50",
};

/**
 * A modal built on the native `<dialog>`: the browser traps focus inside, closes on Escape,
 * and gives focus back to the control that opened it.
 */
export function Dialog({
  open,
  onClose,
  label,
  variant = "panel",
  className,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && ref.current?.close()}
      className={cn(variants[variant], className)}
    >
      {children}
    </dialog>
  );
}
