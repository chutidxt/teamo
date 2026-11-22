"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { FormError } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { MESSAGES } from "@/lib/notice";
import { setProjectStatus } from "./actions";

export function EndProjectZone({ projectId, pending: pendingCount, status }: { projectId: string; pending: number; status: string }) {
  const [target, setTarget] = useState<"COMPLETED" | "CANCELLED" | null>(null);
  const { show } = useToast();
  const [error, action, saving] = useActionState(async (previous: string | null, data: FormData) => {
    const result = await setProjectStatus(projectId, previous, data);
    if (!result) show(data.get("status") === "COMPLETED" ? MESSAGES.projectCompleted : MESSAGES.projectCancelled);
    return result;
  }, null);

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
        <Button variant="dangerOutline" onClick={() => setTarget("CANCELLED")}>Cancel project</Button>
        <Button variant="secondary" onClick={() => setTarget("COMPLETED")}>Mark as completed</Button>
      </div>
      <div className="mt-3"><FormError message={error ?? undefined} /></div>
      {target && (
        <ConfirmModal
          tone={completing ? "neutral" : "danger"} confirmVariant="secondary" busy={saving}
          title={completing ? "Mark as completed?" : "Cancel this project?"}
          description={`${completing ? "The project will be closed as completed." : "The project will be closed as cancelled."}${waiting} This can't be undone.`}
          confirmLabel={completing ? "Mark as completed" : "Cancel project"} cancelLabel={completing ? "Cancel" : "Keep project"}
          onCancel={() => setTarget(null)}
          onConfirm={() => { const data = new FormData(); data.set("status", target); startTransition(() => action(data)); }}
        />
      )}
    </section>
  );
}
