"use client";

import { startTransition, useActionState, useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { FormError } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { MESSAGES } from "@/lib/notice";
import { cancelApplication } from "./actions";

export function CancelApplication({ applicationId }: { applicationId: string }) {
  const [confirming, setConfirming] = useState(false);
  const { show } = useToast();
  const [error, action, pending] = useActionState(async (previousError: string | null) => {
    const result = await cancelApplication(applicationId, previousError);
    setConfirming(false);
    if (!result) show(MESSAGES.applicationWithdrawn);
    return result;
  }, null);
  const closeModal = useCallback(() => {
    if (!pending) setConfirming(false);
  }, [pending]);

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="dangerOutline"
        aria-haspopup="dialog"
        disabled={pending}
        onClick={() => setConfirming(true)}
      >
        Cancel application
      </Button>
      <FormError message={error ?? undefined} />
      {confirming && (
        <ConfirmModal
          title="Cancel application?"
          description="This will withdraw your application. It will remain in your history."
          confirmLabel={pending ? "Cancelling…" : "Confirm cancellation"}
          cancelLabel="Keep application"
          busy={pending}
          onCancel={closeModal}
          onConfirm={() => {
            if (!pending) startTransition(() => action());
          }}
        />
      )}
    </div>
  );
}
