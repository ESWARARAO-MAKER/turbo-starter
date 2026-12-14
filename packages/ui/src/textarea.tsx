import type { TextareaHTMLAttributes } from "react";
import { cn } from "./cn";
import { controlClass } from "./text-input";

export function Textarea({
  className,
  rows = 4,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={rows} className={cn(controlClass, "py-2", className)} {...rest} />;
}
