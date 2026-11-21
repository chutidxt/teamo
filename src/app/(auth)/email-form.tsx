"use client";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import {
  resendConfirmation,
  sendPasswordReset,
  type EmailState,
} from "./email-actions";

export function EmailForm({ kind }: { kind: "signup" | "recovery" }) {
  const [email, setEmail] = useState("");
  const [state, action, pending] = useActionState<EmailState, FormData>(
    (previous, data) => (kind === "signup" ? resendConfirmation : sendPasswordReset)(previous, data),
    {},
  );
  return (
    <form action={action} onSubmit={(event) => {
      event.preventDefault();
      if (pending) return;
      const data = new FormData(event.currentTarget);
      startTransition(() => action(data));
    }} className="flex flex-col gap-4" aria-busy={pending}>
      <FormError message={state.error} />
      {state.message && (
        <p
          role="status"
          className="rounded-lg bg-soft-peach p-4 text-sm text-navy"
        >
          {state.message}
        </p>
      )}
      <Field label="KMUTT email" htmlFor="email" hint="Use your @kmutt.ac.th or @mail.kmutt.ac.th email.">
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="name@kmutt.ac.th"
          autoComplete="email"
          maxLength={254}
          required
          value={email}
          onChange={(event) => setEmail(event.currentTarget.value)}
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
