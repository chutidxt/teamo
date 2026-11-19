"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { setProjectStatus } from "./actions";

export function EndProjectZone({ projectId, pending: pendingCount, status }: { projectId: string; pending: number; status: string }) {
  const [target, setTarget] = useState<"COMPLETED" | "CANCELLED" | null>(null);
  const [error, action, saving] = useActionState(setProjectStatus.bind(null, projectId), null);

  useEffect(() => {
    if (!saving && !error) setTarget(null);
  }, [saving, error, status]);

  if (status === "COMPLETED" || status === "CANCELLED") return null;

  const completing = target === "COMPLETED";
  const waiting = pendingCount === 0 ? "" : ` ${pendingCount} pending ${pendingCount === 1 ? "application" : "applications"} will be rejected automatically.`;

  return (
    <section aria-labelledby="end-title" className="rounded-xl border border-gray-text/35 bg-gray-bg p-4 sm:p-5">
      <h2 id="end-title" className="text-base font-semibold">End this project</h2>
      <p className="mt-1 text-sm text-slate">End the project when the work is done, or cancel it if it won&apos;t go ahead. This can&apos;t be undone.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={() => setTarget("COMPLETED")}>Mark as completed</Button>
        <Button variant="dangerOutline" onClick={() => setTarget("CANCELLED")}>Cancel project</Button>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}
      {target && (
        <ConfirmModal
          tone={completing ? "neutral" : "danger"} confirmVariant="secondary" busy={saving}
          title={completing ? "Mark as completed?" : "Cancel this project?"}
          description={`${completing ? "The project will be closed as completed." : "The project will be closed as cancelled."}${waiting} This can't be undone.`}
          confirmLabel={completing ? "Mark as completed" : "Cancel project"} cancelLabel="Go back"
          onCancel={() => setTarget(null)}
          onConfirm={() => { const data = new FormData(); data.set("status", target); startTransition(() => action(data)); }}
        />
      )}
    </section>
  );
}
