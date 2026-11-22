"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { describedById, Field, FormError, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { MESSAGES } from "@/lib/notice";
import { decideApplication } from "./actions";

export type Decision = "ACCEPTED" | "REJECTED";

export function DecisionButtons({ hasSeat, onChoose, fill = false }: { hasSeat: boolean; onChoose: (decision: Decision) => void; fill?: boolean }) {
  const layout = hasSeat ? "grid-cols-2" : "grid-cols-1";
  return (
    <div className={fill ? `grid ${layout} gap-2` : `grid ${layout} gap-2 sm:flex sm:justify-end`}>
      <Button type="button" variant="neutralOutline" onClick={() => onChoose("REJECTED")}>Reject</Button>
      {hasSeat && <Button type="button" onClick={() => onChoose("ACCEPTED")}>Accept</Button>}
    </div>
  );
}

export function ConfirmDecision({ projectId, applicationId, decision, name, onBack, reason, onReasonChange }: {
  projectId: string; applicationId: string; decision: Decision; name: string; onBack: () => void;
  reason: string; onReasonChange: (reason: string) => void;
}) {
  const { show } = useToast();
  const [error, action, pending] = useActionState(async (previous: string | null, data: FormData) => {
    const result = await decideApplication(projectId, applicationId, previous, data);
    if (!result) {
      onReasonChange("");
      show(data.get("decision") === "ACCEPTED" ? MESSAGES.applicationAccepted : MESSAGES.applicationRejected);
    }
    return result;
  }, null);
  const reasonId = useId();
  const accepting = decision === "ACCEPTED";
  const [reasonError, setReasonError] = useState(false);
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (error && !pending) (accepting ? confirmButton.current : reasonInput.current)?.focus();
  }, [error, pending, accepting]);

  return (
    <form
      action={action}
      noValidate
      className="flex flex-col gap-3 border-t border-border bg-gray-bg p-4 [--color-gray-text:var(--color-slate)] sm:px-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        if (!accepting && !reason.trim()) { setReasonError(true); reasonInput.current?.focus(); return; }
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="decision" value={decision} />
      <p className="text-sm font-semibold">{accepting ? `Accept ${name} into your team?` : `Reject ${name}?`}</p>
      {accepting ? (
        <p className="text-sm text-gray-text">This fills one seat in this position. You can&apos;t undo it here.</p>
      ) : (
        <Field label="Reason for rejecting" htmlFor={reasonId} mark="required" hint="The applicant will see this." error={reasonError ? "Enter a reason for rejecting." : undefined}>
          <Textarea ref={reasonInput} id={reasonId} name="reason" rows={3} autoFocus disabled={pending} value={reason} aria-invalid={reasonError || undefined} aria-describedby={describedById(reasonId)} onChange={(event) => { setReasonError(false); onReasonChange(event.currentTarget.value); }} />
        </Field>
      )}
      <FormError message={error ?? undefined} />
      <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <Button type="button" variant="outline" disabled={pending} onClick={onBack} autoFocus={accepting}>Go back</Button>
        <Button ref={confirmButton} type="submit" variant={accepting ? "primary" : "danger"} disabled={pending}>
          {pending ? "Saving…" : accepting ? "Confirm accept" : "Reject applicant"}
        </Button>
      </div>
    </form>
  );
}
