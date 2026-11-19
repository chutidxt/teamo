"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { FormError } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { MESSAGES } from "@/lib/notice";
import { ButtonLink } from "@/components/ui/button";
import { setProjectStatus } from "./actions";

type Modal = "close" | "full" | "dates" | null;

export function RecruitingSwitch({ projectId, accepting, full, deadlinePassed, eventPassed, text }: {
  projectId: string; accepting: boolean; full: boolean; deadlinePassed: boolean; eventPassed: boolean; text: string;
}) {
  const [modal, setModal] = useState<Modal>(null);
  const { show } = useToast();
  const [error, action, pending] = useActionState(async (previous: string | null, data: FormData) => {
    const result = await setProjectStatus(projectId, previous, data);
    if (!result) show(data.get("status") === "OPEN" ? MESSAGES.applicationsReopened : MESSAGES.applicationsClosed);
    return result;
  }, null);

  useEffect(() => {
    if (!pending && !error) setModal(null);
  }, [pending, error, accepting]);

  function submit(status: "OPEN" | "CLOSED") {
    const data = new FormData();
    data.set("status", status);
    startTransition(() => action(data));
  }

  function toggle() {
    if (pending) return;
    if (accepting) setModal("close");
    else if (full) setModal("full");
    else if (deadlinePassed || eventPassed) setModal("dates");
    else submit("OPEN");
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-14 items-center justify-between gap-4 rounded-xl bg-soft-peach px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p id="accepting-label" className="text-sm font-semibold">Accepting applications</p>
          <p id="accepting-hint" className="text-sm text-slate">{text}</p>
        </div>
        <span aria-hidden="true" className="ml-auto text-sm font-semibold">{accepting ? "Open" : "Closed"}</span>
        <button
          type="button" role="switch" aria-checked={accepting} aria-labelledby="accepting-label" aria-describedby="accepting-hint"
          disabled={pending} onClick={toggle}
          className="group relative flex h-11 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          <span aria-hidden="true" className={`relative h-7 w-12 rounded-full transition-colors after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-pure-white after:transition-transform ${accepting ? "bg-primary after:translate-x-5" : "bg-gray-text/40"}`} />
        </button>
      </div>
      <FormError message={error ?? undefined} />
      {modal === "close" && (
        <ConfirmModal tone="neutral" title="Close applications?" confirmLabel="Close applications" cancelLabel="Keep open" busy={pending}
          description="People won't be able to apply until you turn this back on. You can still review applications you already have."
          onCancel={() => setModal(null)} onConfirm={() => submit("CLOSED")} />
      )}
      {(modal === "full" || modal === "dates") && (
        <ReopenHelp full={modal === "full"} eventPassed={eventPassed} deadlinePassed={deadlinePassed} projectId={projectId} onClose={() => setModal(null)} />
      )}
    </div>
  );
}

function ReopenHelp({ full, eventPassed, deadlinePassed, projectId, onClose }: { full: boolean; eventPassed: boolean; deadlinePassed: boolean; projectId: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const what = eventPassed && deadlinePassed ? "The event and application dates have" : eventPassed ? "The event date has" : "The application date has";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="reopen-title" className="flex w-full max-w-xs flex-col gap-4 rounded-2xl bg-pure-white p-5 text-center shadow-picker sm:max-w-sm">
        <h2 id="reopen-title" className="text-lg font-bold">{full ? "All positions are filled" : "Pick a new date to reopen"}</h2>
        <p className="text-sm text-gray-text">
          {full ? "Everyone you need has joined, so nobody is left to apply. To reopen, raise the team size and add openings to a position in Edit project."
            : `${what} passed. Pick a new date, or clear it, in Edit project to reopen applications.`}
        </p>
        <ButtonLink href={`/projects/${projectId}/edit?from=manage`}>{full ? "Add openings" : "Go to Edit project"}</ButtonLink>
        <button type="button" onClick={onClose} autoFocus className="min-h-11 rounded-lg border border-navy text-sm font-semibold">Not now</button>
      </div>
    </div>
  );
}
