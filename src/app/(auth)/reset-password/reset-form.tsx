"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { resetPassword, type ResetState } from "./actions";
export function ResetForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(
    resetPassword,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-4" aria-busy={pending}>
      <FormError message={state.error} />
      <Field
        label="New password"
        htmlFor="password"
        hint="Use 8–128 characters. Choose a password for Teamo, not your university email password."
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
        />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm">
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
        />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </Button>
      <Link href="/forgot-password" className="text-center text-sm underline">
        Request a new reset link
      </Link>
    </form>
  );
}
