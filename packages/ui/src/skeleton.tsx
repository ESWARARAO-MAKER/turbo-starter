import { cn } from "./cn";

/** A grey placeholder shown while content loads. Hidden from screen readers; label the list that holds it. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-card bg-surface-2", className)} />;
}
