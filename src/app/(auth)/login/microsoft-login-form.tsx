"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { MicrosoftIcon } from "@/components/ui/icons";
import { logInWithMicrosoft, type FormState } from "./actions";

// Sits under the email form on Log in and Sign up, after an "or" divider.
export function MicrosoftLoginForm() {
  const [state, action, pending] = useActionState<FormState>(logInWithMicrosoft, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex items-center gap-3 text-sm text-gray-text" role="separator" aria-label="or">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        or
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>
      <FormError message={state.error} />
      <Button type="submit" variant="outline" disabled={pending}>
        <MicrosoftIcon className="size-5 shrink-0" />
        {pending ? "Connecting to Microsoft…" : "Continue with Microsoft"}
      </Button>
      <p className="text-center text-xs text-gray-text">Use your @kmutt.ac.th or @mail.kmutt.ac.th account.</p>
    </form>
  );
}
