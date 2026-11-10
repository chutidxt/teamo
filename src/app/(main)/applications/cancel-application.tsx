"use client";

import { useActionState, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { cancelApplication } from "./actions";

export function CancelApplication({ applicationId }: { applicationId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, action, pending] = useActionState(cancelApplication.bind(null, applicationId), null);
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <div>
      <Button
        ref={trigger}
        type="button"
        variant="outline"
        aria-expanded={confirming}
        aria-controls={panelId}
        disabled={pending}
        onClick={() => setConfirming(!confirming)}
      >
        Cancel application
      </Button>
      <div id={panelId} hidden={!confirming}>
        <form action={action} className="mt-3 flex flex-col gap-3 rounded-lg bg-gray-bg p-4">
          <p className="text-sm">Withdraw this application? It will remain in your history.</p>
          <FormError message={error ?? undefined} />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                setConfirming(false);
                trigger.current?.focus();
              }}
            >
              Keep application
            </Button>
            <Button type="submit" variant="secondary" disabled={pending}>
              {pending ? "Cancelling..." : "Confirm cancellation"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
