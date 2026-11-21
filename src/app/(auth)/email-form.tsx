"use client";
import { startTransition, useActionState, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { describedById, Field, FormError, Input } from "@/components/ui/field";
import { EMAIL_MAX, validEmail } from "@/lib/auth-email";
import { useBannerError, useFieldErrors } from "@/lib/use-field-errors";
import {
  resendConfirmation,
  sendPasswordReset,
  type EmailState,
} from "./email-actions";

export function EmailForm({ kind }: { kind: "signup" | "recovery" }) {
  const [email, setEmail] = useState("");
  const [state, action, pending] = useActionState<EmailState, FormData>(
    kind === "signup" ? resendConfirmation : sendPasswordReset,
    {},
  );
  const errors = useFieldErrors({ email }, {
    email: (value) => (value.trim() ? (validEmail(value.trim()) ? undefined : "Enter a valid email address.") : "Enter your email address."),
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
      {state.message && (
        <p
          role="status"
          className="rounded-lg bg-soft-peach p-4 text-sm text-navy"
        >
          {state.message}
        </p>
      )}
      <Field
        label="KMUTT email"
        htmlFor="email"
        mark="required"
        hint="Use your @kmutt.ac.th or @mail.kmutt.ac.th email."
        error={errors.error("email")}
      >
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="name@kmutt.ac.th"
          autoComplete="email"
          maxLength={EMAIL_MAX}
          value={email}
          onChange={(event) => { setEmail(event.currentTarget.value); banner.dismiss(); }}
          onBlur={() => errors.touch("email")}
          aria-invalid={errors.error("email") ? true : undefined}
          aria-describedby={describedById("email")}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending
          ? "Sending…"
          : kind === "signup"
            ? "Resend confirmation email"
            : "Send reset link"}
      </Button>
      <ButtonLink variant="ghost" href="/login" className="self-center">
        Back to log in
      </ButtonLink>
    </form>
  );
}
