"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Textarea } from "@/components/ui/field";
import { decideApplication } from "./actions";

type Decision = "ACCEPTED" | "REJECTED";

export function DecisionForm({ projectId, applicationId, hasSeat, reason, onReasonChange }: {
  projectId: string; applicationId: string; hasSeat: boolean;
  reason: string; onReasonChange: (reason: string) => void;
}) {
  const [decision, setDecision] = useState<Decision | null>(null);
  const reasonId = useId();
  const acceptButton = useRef<HTMLButtonElement>(null);
  const rejectButton = useRef<HTMLButtonElement>(null);
  const lastDecision = useRef<Decision | null>(null);

  useEffect(() => {
    if (decision !== null) return;
    const last = lastDecision.current;
    if (last) {
      const target = last === "ACCEPTED" && hasSeat ? acceptButton : rejectButton;
      target.current?.focus();
    }
    lastDecision.current = null;
  }, [decision, hasSeat]);

  return decision === null ? (
    <div className="flex flex-wrap gap-2">
      <Button ref={acceptButton} type="button" variant="secondary" disabled={!hasSeat} onClick={() => setDecision("ACCEPTED")}>Accept applicant</Button>
      <Button ref={rejectButton} type="button" variant="outline" onClick={() => setDecision("REJECTED")}>Reject applicant</Button>
      {!hasSeat && <p className="basis-full text-sm text-gray-text">This position is full. You can still review or reject pending applications.</p>}
    </div>
  ) : (
    <ConfirmDecision
      projectId={projectId}
      applicationId={applicationId}
      decision={decision}
      reasonId={reasonId}
      reason={reason}
      onReasonChange={onReasonChange}
      onBack={() => {
        lastDecision.current = decision;
        setDecision(null);
      }}
    />
  );
}

function ConfirmDecision({ projectId, applicationId, decision, reasonId, reason, onReasonChange, onBack }: {
  projectId: string;
  applicationId: string;
  decision: Decision;
  reasonId: string;
  reason: string;
  onReasonChange: (reason: string) => void;
  onBack: () => void;
}) {
  const [error, action, pending] = useActionState(async (previous: string | null, data: FormData) => {
    const result = await decideApplication(projectId, applicationId, previous, data);
    if (!result) onReasonChange("");
    return result;
  }, null);
  const accepting = decision === "ACCEPTED";
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (error && !pending) (accepting ? confirmButton.current : reasonInput.current)?.focus();
  }, [error, pending, accepting]);

  return (
    <form
      action={action}
      className="flex flex-col gap-3 rounded-lg bg-gray-bg p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="decision" value={decision} />
      <p className="text-sm font-semibold">{accepting ? "Accept this applicant into your team?" : "Reject this application?"}</p>
      <p className="text-sm text-gray-text">{accepting ? "This will fill one seat in this position. This decision cannot be undone here." : "The applicant will see your feedback in My Applications. This decision cannot be undone here."}</p>
      {!accepting && (
        <Field label="Rejection feedback (required)" htmlFor={reasonId}>
          <Textarea ref={reasonInput} id={reasonId} name="reason" required autoFocus disabled={pending} value={reason} onChange={(event) => onReasonChange(event.currentTarget.value)} />
        </Field>
      )}
      <FormError message={error ?? undefined} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ghost" disabled={pending} onClick={onBack} autoFocus={accepting}>Back</Button>
        <Button ref={confirmButton} type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving..." : accepting ? "Confirm acceptance" : "Confirm rejection"}
        </Button>
      </div>
    </form>
  );
}
