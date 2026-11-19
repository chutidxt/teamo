"use client";

import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { AlertIcon, CheckIcon, CloseIcon } from "@/components/ui/icons";
import { getLegacyNotice, getNotice, type Notice } from "@/lib/notice";

type ToastItem = Notice & { id: number; leaving: boolean };

const LIFETIME = { success: 4000, error: 6000 } as const;
const LEAVE_MS = 200;
const MAX_VISIBLE = 3;

const ToastContext = createContext<{ show: (notice: Notice) => void }>({ show: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)));
    window.setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), LEAVE_MS);
  }, []);

  const show = useCallback((notice: Notice) => {
    setToasts((list) => {
      if (list.some((toast) => !toast.leaving && toast.message === notice.message)) return list;
      return [...list, { ...notice, id: nextId.current++, leaving: false }].slice(-MAX_VISIBLE);
    });
  }, []);

  useEffect(() => {
    if (toasts.length === 0) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      toasts.forEach((toast) => dismiss(toast.id));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toasts, dismiss]);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Suspense fallback={null}>
        <NoticeFromUrl />
      </Suspense>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 md:bottom-auto md:top-20"
      >
        {toasts.map((toast) => (
          <ToastPill key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function NoticeFromUrl() {
  const { show } = useToast();
  const params = useSearchParams();
  const notice = params.get("notice");
  const password = params.get("password");

  useEffect(() => {
    const found = getNotice(notice) ?? getLegacyNotice("password", password);
    if (found) show(found);
    if (!notice) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("notice");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [notice, password, show]);

  return null;
}

const tones = {
  success: { box: "border-success-line bg-success-soft", icon: "text-success", Icon: CheckIcon },
  error: { box: "border-danger-line bg-danger-soft", icon: "text-danger", Icon: AlertIcon },
} as const;

function ToastPill({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const paused = useRef(false);
  const remaining = useRef<number>(LIFETIME[toast.tone]);
  const { id } = toast;

  useEffect(() => {
    let last = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (!paused.current) remaining.current -= now - last;
      last = now;
      if (remaining.current <= 0) {
        window.clearInterval(timer);
        onDismiss(id);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [id, onDismiss]);

  const { box, icon, Icon } = tones[toast.tone];
  return (
    <div
      onMouseEnter={() => { paused.current = true; }}
      onMouseLeave={() => { paused.current = false; }}
      onFocus={() => { paused.current = true; }}
      onBlur={() => { paused.current = false; }}
      className={`toast-enter pointer-events-auto flex w-fit max-w-full items-center gap-2 rounded-full border py-1.5 pl-3.5 pr-1.5 text-sm font-medium text-navy transition-opacity duration-200 motion-reduce:transition-none ${box} ${toast.leaving ? "opacity-0" : ""}`}
    >
      <Icon className={`size-[1.125rem] shrink-0 ${icon}`} aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{toast.message}</span>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(id)}
        className="relative flex size-8 shrink-0 cursor-pointer after:absolute after:-inset-1.5 after:content-[''] items-center justify-center rounded-full text-gray-text hover:bg-navy/10 hover:text-navy focus-visible:outline-2 focus-visible:outline-primary"
      >
        <CloseIcon className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
