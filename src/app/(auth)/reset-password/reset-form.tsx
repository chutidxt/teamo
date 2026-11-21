"use client";
import { startTransition, useActionState, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { describedById, Field, FormError } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { useBannerError, useFieldErrors } from "@/lib/use-field-errors";
import { PASSWORD_MIN, PASSWORD_MAX } from "@/lib/password";
import { resetPassword, type ResetState } from "./actions";
export function ResetForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, action, pending] = useActionState<ResetState, FormData>(
    resetPassword,
    {},
  );
  const errors = useFieldErrors({ password, confirm }, {
    password: (value) => (value ? (value.length < PASSWORD_MIN ? `Use at least ${PASSWORD_MIN} characters.` : undefined) : "Enter a new password."),
    confirm: (value, values) => (value ? (value === values.password ? undefined : "Passwords do not match.") : "Confirm your new password."),
  });
  const banner = useBannerError(state, state.error);
  return (
    <form action={action} noValidate onSubmit={(event) => {
      event.preventDefault();
      if (pending || !errors.submit()) return;
      const data = new FormData(event.currentTarget);
      startTransition(() => action(data));
    }} className="flex flex-col gap-4" aria-busy={pending}>
      <FormError message={banner.message} />
      <Field
        label="New password"
        htmlFor="password"
        mark="required"
        error={errors.error("password")}
        hint={`Use ${PASSWORD_MIN}–${PASSWORD_MAX} characters. Choose a password for Teamo, not your university email password.`}
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          value={password}
          onValueChange={(value) => { setPassword(value); banner.dismiss(); }}
          onBlur={() => errors.touch("password")}
          aria-invalid={errors.error("password") ? true : undefined}
          aria-describedby={describedById("password")}
        />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm" mark="required" error={errors.error("confirm")}>
        <PasswordInput
          id="confirm"
          name="confirm"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          value={confirm}
          onValueChange={(value) => { setConfirm(value); banner.dismiss(); }}
          onBlur={() => errors.touch("confirm")}
          aria-invalid={errors.error("confirm") ? true : undefined}
          aria-describedby={describedById("confirm")}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </Button>
      <ButtonLink variant="ghost" href="/forgot-password" className="self-center">
        Request a new reset link
      </ButtonLink>
    </form>
  );
}
