export interface ToastItem {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Announced politely to screen readers. Sits above the bottom navigation on phones. */
export function ToastViewport({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 rounded-lg bg-text px-4 py-2 text-sm text-bg shadow-lg"
        >
          <span>{toast.message}</span>
          {toast.actionLabel && (
            <button
              type="button"
              onClick={toast.onAction}
              className="min-h-9 rounded px-2 font-medium text-bg underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-bg"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
