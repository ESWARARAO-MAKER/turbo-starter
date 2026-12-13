import { cn } from "./cn";
import { CheckIcon } from "./icons";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

/** A round check button. It is a real button with `role="checkbox"`, so keyboard and screen readers work. */
export function Checkbox({ checked, onChange, label }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
    >
      <span
        className={cn(
          "inline-flex size-6 items-center justify-center rounded-full border-2 transition-colors",
          checked ? "border-accent bg-accent text-accent-text" : "border-muted text-transparent",
        )}
      >
        <CheckIcon width={14} height={14} strokeWidth={3} />
      </span>
    </button>
  );
}
