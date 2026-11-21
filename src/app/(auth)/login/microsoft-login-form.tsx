"use client";

import { useActionState } from "react";
import { FormError } from "@/components/ui/field";
import { MicrosoftIcon } from "@/components/ui/icons";
import { logInWithMicrosoft, type FormState } from "./actions";

export function MicrosoftLoginForm() {
  const [state, action, pending] = useActionState<FormState>(logInWithMicrosoft, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <FormError message={state.error} />
      <button
        type="submit"
        disabled={pending}
        className="flex w-full cursor-pointer items-center gap-3.5 rounded-xl border border-border bg-pure-white px-4 py-3 text-left transition-colors hover:bg-gray-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <MicrosoftIcon className="size-5 shrink-0" />
        <span className="flex flex-col">
          <span className="text-sm font-semibold text-navy">
            {pending ? "Connecting to Microsoft..." : "Continue with Microsoft"}
          </span>
          <span className="text-xs text-gray-text">@kmutt.ac.th or @mail.kmutt.ac.th</span>
        </span>
      </button>
    </form>
  );
}
