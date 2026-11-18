"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { logInWithMicrosoft, type FormState } from "./actions";

export function MicrosoftLoginForm() {
  const [state, action, pending] = useActionState<FormState>(logInWithMicrosoft, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <FormError message={state.error} />
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Connecting to Microsoft..." : "Continue with Microsoft"}
      </Button>
      <p className="text-center text-xs text-gray-text">Use your KMUTT Microsoft account.</p>
    </form>
  );
}
