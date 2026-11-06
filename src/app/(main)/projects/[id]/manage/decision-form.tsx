"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Textarea } from "@/components/ui/field";
import { decideApplication } from "./actions";

type Decision = "ACCEPTED" | "REJECTED";

export function DecisionForm({ projectId, applicationId, hasSeat }: { projectId: string; applicationId: string; hasSeat: boolean }) {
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
      <Button ref={acceptButton} type="button" variant="secondary" disabled={!hasSeat} onClick={() => setDecision("ACCEPTED")}>รับเข้าทีม</Button>
      <Button ref={rejectButton} type="button" variant="outline" onClick={() => setDecision("REJECTED")}>ไม่รับผู้สมัคร</Button>
      {!hasSeat && <p className="basis-full text-sm text-gray-text">ตำแหน่งนี้รับครบแล้ว</p>}
    </div>
  ) : (
    <ConfirmDecision
      projectId={projectId}
      applicationId={applicationId}
      decision={decision}
      reasonId={reasonId}
      onBack={() => {
        lastDecision.current = decision;
        setDecision(null);
      }}
    />
  );
}

function ConfirmDecision({ projectId, applicationId, decision, reasonId, onBack }: {
  projectId: string;
  applicationId: string;
  decision: Decision;
  reasonId: string;
  onBack: () => void;
}) {
  const [error, action, pending] = useActionState(decideApplication.bind(null, projectId, applicationId), null);
  const accepting = decision === "ACCEPTED";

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
      <p className="text-sm font-semibold">{accepting ? "ยืนยันรับผู้สมัครคนนี้เข้าทีมไหม?" : "ผู้สมัครจะเห็นเหตุผลที่คุณระบุใน My Applications"}</p>
      {!accepting && (
        <Field label="เหตุผลที่ไม่รับผู้สมัคร" htmlFor={reasonId}>
          <Textarea id={reasonId} name="reason" required autoFocus />
        </Field>
      )}
      <FormError message={error ?? undefined} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ghost" disabled={pending} onClick={onBack} autoFocus={accepting}>กลับ</Button>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "กำลังบันทึก..." : accepting ? "ยืนยันรับเข้าทีม" : "ยืนยันไม่รับ"}
        </Button>
      </div>
    </form>
  );
}
