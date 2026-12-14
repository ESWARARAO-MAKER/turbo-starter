import type { InputHTMLAttributes } from "react";
import { cn } from "./cn";

/** The look shared by every text-like control (input, textarea, select). */
export const controlClass = cn(
  "min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-base text-text placeholder:text-muted",
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
  "aria-[invalid=true]:border-danger disabled:opacity-50",
);

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClass, className)} {...rest} />;
}
