"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { describedById, Field, FormError, Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { EMAIL_MAX, validEmail } from "@/lib/auth-email";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password";
import { useBannerError, useFieldErrors } from "@/lib/use-field-errors";
import { AuthLink } from "../auth-link";
import { MicrosoftLoginForm } from "../login/microsoft-login-form";
import { signUp, type SignUpState } from "./actions";

export function SignUpForm() {
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUp, {});
  // เก็บค่าไว้ใน state เพื่อให้ข้อมูลยังอยู่เมื่อสมัครไม่สำเร็จ
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const errors = useFieldErrors({ email, password, confirm }, {
    email: (value) => (value.trim() ? (validEmail(value.trim()) ? undefined : "Enter a valid email address.") : "Enter your email address."),
    password: (value) => (value ? (value.length < PASSWORD_MIN ? `Password must be at least ${PASSWORD_MIN} characters.` : undefined) : "Enter a password."),
    confirm: (value, values) => (value ? (value === values.password ? undefined : "Passwords do not match.") : "Confirm your password."),
  });
  const banner = useBannerError(state, state.error);

  if (state.sentTo) {
    return (
      <Card className="flex flex-col gap-2">
        <p className="font-semibold" role="status">Check your email to confirm your account</p>
        <p className="text-sm text-gray-text">
          If this address can be registered, a confirmation link will be sent to <strong>{state.sentTo}</strong>. Check your inbox and junk folder.
        </p>
        <div className="mt-2 flex flex-col gap-3">
          <ButtonLink variant="outline" href="/verify-email">Resend confirmation email</ButtonLink>
          <ButtonLink href="/login">Back to log in</ButtonLink>
        </div>
      </Card>
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || !errors.submit()) return;
    const formData = new FormData(e.currentTarget);
    startTransition(() => action(formData));
  }

  return (
    <>
      <form action={action} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={banner.message} />
        <Field
          label="Email"
          htmlFor="email"
          mark="required"
          hint="Use your @kmutt.ac.th or @mail.kmutt.ac.th email."
          error={errors.error("email")}
        >
          <Input
            id="email"
            name="email"
            type="email"
            maxLength={EMAIL_MAX}
            autoComplete="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); banner.dismiss(); }}
            onBlur={() => errors.touch("email")}
            aria-invalid={errors.error("email") ? true : undefined}
            aria-describedby={describedById("email")}
          />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          mark="required"
          hint={`${PASSWORD_MIN}–${PASSWORD_MAX} characters`}
          error={errors.error("password")}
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
        <Field label="Confirm password" htmlFor="confirm" mark="required" error={errors.error("confirm")}>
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
          {pending ? "Signing up…" : "Sign up"}
        </Button>
      </form>
      <MicrosoftLoginForm />
      <p className="text-center text-sm text-gray-text">
        Already have an account? <AuthLink href="/login" className="font-semibold text-navy">Log in</AuthLink>
      </p>
    </>
  );
}
