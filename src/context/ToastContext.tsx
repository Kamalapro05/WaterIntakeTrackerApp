import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

type ToastKind = "success" | "error" | "info";

interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
  leaving?: boolean;
}

interface ToastApi {
  push: (kind: ToastKind, title: string, message?: string) => void;
}

const ToastContext = createContext<ToastApi>({ push: () => {} });

export function useToast(): ToastApi {
  return useContext(ToastContext);
}

const KIND_STYLE: Record<ToastKind, { border: string; iconBg: string; icon: ReactNode }> = {
  success: {
    border: "border-l-tide",
    iconBg: "bg-tide/12 text-tide",
    icon: (
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M4 10.5l4 4L16 6.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  error: {
    border: "border-l-coral",
    iconBg: "bg-coral/12 text-coral",
    icon: (
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M10 5v6" strokeLinecap="round" />
        <circle cx="10" cy="14.6" r="0.6" fill="currentColor" />
      </svg>
    ),
  },
  info: {
    border: "border-l-aqua",
    iconBg: "bg-aqua/15 text-ocean",
    icon: (
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M10 3C10 3 4.5 9.5 4.5 13a5.5 5.5 0 0 0 11 0C15.5 9.5 10 3 10 3Z" strokeLinejoin="round" />
      </svg>
    ),
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 240);
  }, []);

  const push = useCallback(
    (kind: ToastKind, title: string, message?: string) => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, kind, title, message }]);
      setTimeout(() => dismiss(id), 3800);
    },
    [dismiss]
  );

  const api = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[90] flex w-[min(92vw,360px)] flex-col gap-2.5">
        {toasts.map((t) => {
          const style = KIND_STYLE[t.kind];
          return (
            <div
              key={t.id}
              role="status"
              className={`toast-card pointer-events-auto flex items-start gap-3 rounded-xl border border-line ${style.border} border-l-4 bg-mist px-4 py-3 shadow-[0_18px_40px_-16px_rgba(6,51,62,0.35)] ${
                t.leaving ? "toast-out" : ""
              }`}
            >
              <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${style.iconBg}`}>
                {style.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-ink">{t.title}</p>
                {t.message && <p className="mt-0.5 text-[13px] leading-snug font-medium text-ocean/85">{t.message}</p>}
              </div>
              <button
                onClick={() => dismiss(t.id)}
                className="cursor-pointer rounded-full p-1 text-ocean/50 transition-colors hover:bg-seafoam/70 hover:text-ink"
                aria-label="Dismiss notification"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
