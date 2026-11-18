"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ConfirmModal } from "@/components/ui/confirm-modal";

type Pending = { kind: "href"; href: string } | { kind: "back" } | { kind: "reload" };

export function useLeaveGuard({
  dirty,
  href,
  onLeave,
  title = "Discard this project?",
  description = "Everything you entered will be lost.",
  confirmLabel = "Discard",
  cancelLabel = "Keep editing",
}: {
  dirty: boolean;
  href: string;
  onLeave?: () => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}): { requestLeave: () => void; dialog: ReactNode; releaseGuard: () => void; rearmGuard: () => void } {
  const router = useRouter();
  const [pending, setPending] = useState<Pending | null>(null);
  const armed = useRef(true);
  const pushed = useRef(false);

  const addEntry = useCallback(() => {
    if (pushed.current) return;
    window.history.pushState(null, "", window.location.href);
    pushed.current = true;
  }, []);

  useEffect(() => {
    if (!dirty) return;
    addEntry();

    function onClick(event: MouseEvent) {
      if (!armed.current || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setPending({ kind: "href", href: `${url.pathname}${url.search}${url.hash}` });
    }

    function onPopState() {
      if (!armed.current) return;
      pushed.current = false;
      addEntry();
      setPending({ kind: "back" });
    }

    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (!armed.current) return;
      event.preventDefault();
      event.returnValue = "";
    }

    function onKeyDown(event: KeyboardEvent) {
      if (!armed.current) return;
      const reload = event.key === "F5" || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "r");
      if (!reload) return;
      event.preventDefault();
      setPending({ kind: "reload" });
    }

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [dirty, addEntry]);

  const releaseGuard = useCallback(() => {
    armed.current = false;
  }, []);

  const rearmGuard = useCallback(() => {
    armed.current = true;
    addEntry();
  }, [addEntry]);

  const requestLeave = useCallback(() => {
    if (dirty && armed.current) setPending({ kind: "href", href });
    else if (onLeave) onLeave();
    else router.push(href);
  }, [dirty, href, onLeave, router]);

  function confirmLeave() {
    const target = pending;
    setPending(null);
    armed.current = false;
    if (target?.kind === "reload") {
      window.location.reload();
      return;
    }
    if (onLeave && (target?.kind === "back" || !target?.href || target.href === href)) {
      onLeave();
      return;
    }
    if (target?.kind === "back") {
      window.history.go(pushed.current ? -2 : -1);
      return;
    }
    const to = target?.href ?? href;
    if (pushed.current) router.replace(to);
    else router.push(to);
  }

  const dialog = pending ? (
    <ConfirmModal
      tone="danger"
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      onConfirm={confirmLeave}
      onCancel={() => setPending(null)}
    />
  ) : null;

  return { requestLeave, dialog, releaseGuard, rearmGuard };
}
