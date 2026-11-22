"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";
import { AlertIcon } from "./icons";

export function ConfirmModal({
  tone = "danger",
  title,
  description,
  confirmLabel,
  cancelLabel = "Keep editing",
  icon,
  confirmVariant,
  busy = false,
  onConfirm,
  onCancel,
}: {
  tone?: "danger" | "neutral";
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  icon?: ReactNode;
  confirmVariant?: "primary" | "secondary";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const cancel = useRef(onCancel);
  useEffect(() => {
    cancel.current = onCancel;
  });

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        cancel.current();
        return;
      }
      if (event.key !== "Tab" || !panel.current) return;
      const focusable = [...panel.current.querySelectorAll<HTMLElement>("button:not(:disabled)")];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"
      onPointerDown={(event) => event.target === event.currentTarget && onCancel()}
    >
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
        className="flex w-full max-w-xs flex-col items-center gap-4 rounded-2xl bg-pure-white p-5 text-center shadow-picker sm:max-w-sm"
      >
        <span
          aria-hidden="true"
          className={cn("flex size-10 items-center justify-center rounded-full", tone === "danger" ? "bg-danger/10 text-danger" : "bg-soft-peach text-primary")}
        >
          {icon ?? <AlertIcon className="size-5" />}
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 id="confirm-title" className="text-lg font-bold">
            {title}
          </h2>
          <p id="confirm-description" className="text-sm text-gray-text">
            {description}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2">
          <Button ref={cancelRef} type="button" variant="outline" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button type="button" variant={tone === "danger" ? "danger" : confirmVariant ?? "primary"} onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
