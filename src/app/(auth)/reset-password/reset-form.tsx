"use client";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { PASSWORD_MIN, PASSWORD_MAX } from "@/lib/password";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import { resetPassword, type ResetState } from "./actions";
export function ResetForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, action, pending] = useActionState<ResetState, FormData>(
    resetPassword,
    {},
  );
  const { dialog } = useLeaveGuard({
    dirty: Boolean(password || confirm),
    href: "/forgot-password",
    title: "Discard your password changes?",
    description: "Your new password won't be saved.",
  });
  return (
    <form action={action} onSubmit={(event) => {
      event.preventDefault();
      if (pending) return;
      const data = new FormData(event.currentTarget);
      startTransition(() => action(data));
    }} className="flex flex-col gap-4" aria-busy={pending}>
      {dialog}
      <FormError message={state.error} />
      <Field
        label="New password"
        htmlFor="password"
        hint={`Use ${PASSWORD_MIN}–${PASSWORD_MAX} characters. Choose a password for Teamo, not your university email password.`}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          required
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
        />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm">
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          required
          value={confirm}
          onChange={(event) => setConfirm(event.currentTarget.value)}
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
