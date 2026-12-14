import type { SelectHTMLAttributes } from "react";
import { cn } from "./cn";
import { controlClass } from "./text-input";

/** A native select: works with every phone's own picker and every keyboard. Pass `<option>` children. */
export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(controlClass, className)} {...rest} />;
}
