"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import {
  resendConfirmation,
  sendPasswordReset,
  type EmailState,
} from "./email-actions";

export function EmailForm({ kind }: { kind: "signup" | "recovery" }) {
  const [state, action, pending] = useActionState<EmailState, FormData>(
    kind === "signup" ? resendConfirmation : sendPasswordReset,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-4" aria-busy={pending}>
      <FormError message={state.error} />
      {state.message && (
        <p
          role="status"
          className="rounded-lg bg-soft-peach p-4 text-sm text-navy"
        >
          {state.message}
        </p>
      )}
      <Field label="KMUTT email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
        />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending
          ? "Sending…"
          : kind === "signup"
            ? "Resend confirmation email"
            : "Send reset link"}
      </Button>
      <Link href="/login" className="text-center text-sm underline">
        Back to log in
      </Link>
    </form>
  );
}
