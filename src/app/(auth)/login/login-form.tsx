"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { describedById, Field, FormError, Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { EMAIL_MAX, validEmail } from "@/lib/auth-email";
import { useBannerError, useFieldErrors } from "@/lib/use-field-errors";
import { AuthLink } from "../auth-link";
import { logIn, type FormState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(logIn, {});
  // เก็บค่าไว้ใน state เพื่อให้ข้อมูลยังอยู่เมื่อ Log in ไม่สำเร็จ
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const errors = useFieldErrors({ email, password }, {
    email: (value) => (value.trim() ? (validEmail(value.trim()) ? undefined : "Enter a valid email address.") : "Enter your email address."),
    password: (value) => (value ? undefined : "Enter your password."),
  });
  const banner = useBannerError(state, state.error);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    // ส่งเองแทน <form action> เพื่อไม่ให้ React ล้างค่าในฟอร์มหลังส่ง
    e.preventDefault();
    if (!errors.submit()) return;
    const formData = new FormData(e.currentTarget);
    startTransition(() => action(formData));
  }

  return (
    <form action={action} onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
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
          aria-invalid={errors.error("email") ? true : undefined}
          aria-describedby={describedById("email")}
        />
      </Field>
      <Field label="Password" htmlFor="password" mark="required" error={errors.error("password")}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onValueChange={(value) => { setPassword(value); banner.dismiss(); }}
          aria-invalid={errors.error("password") ? true : undefined}
          aria-describedby={describedById("password")}
        />
      </Field>
      <AuthLink href="/forgot-password" className="-mt-2 self-end py-1 text-sm font-medium text-navy">
        Forgot password?
      </AuthLink>
      <Button type="submit" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </Button>
    </form>
  );
}
