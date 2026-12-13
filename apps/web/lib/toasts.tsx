"use client";

import { ToastViewport } from "@starter/ui";
import type { ToastItem } from "@starter/ui";
import { createContext, useCallback, useContext, useState } from "react";
import type { ReactNode } from "react";

interface ToastApi {
  show: (
    message: string,
    options?: { actionLabel?: string; onAction?: () => void; durationMs?: number },
  ) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastApi>({ show: () => "", dismiss: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback(
    (id: string) => setToasts((current) => current.filter((t) => t.id !== id)),
    [],
  );
  const show: ToastApi["show"] = useCallback(
    (message, options = {}) => {
      const id = crypto.randomUUID();
      const item: ToastItem = {
        id,
        message,
        ...(options.actionLabel ? { actionLabel: options.actionLabel } : {}),
        onAction: () => {
          options.onAction?.();
          dismiss(id);
        },
      };
      setToasts((current) => [...current, item]);
      setTimeout(() => dismiss(id), options.durationMs ?? 5000);
      return id;
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ show, dismiss }}>
      {children}
      <ToastViewport toasts={toasts} />
    </ToastContext.Provider>
  );
}

export const useToasts = () => useContext(ToastContext);
