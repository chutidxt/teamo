"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { logIn, type FormState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(logIn, {});
  // เก็บค่าไว้ใน state เพื่อให้ข้อมูลยังอยู่เมื่อ Log in ไม่สำเร็จ
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    // ส่งเองแทน <form action> เพื่อไม่ให้ React ล้างค่าในฟอร์มหลังส่ง
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => action(formData));
  }

  return (
    <form action={action} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FormError message={state.error} />
      <Field label="Email" htmlFor="email" hint="Use your @kmutt.ac.th or @mail.kmutt.ac.th email.">
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="name@kmutt.ac.th"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field label="Password" htmlFor="password">
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onValueChange={setPassword}
        />
      </Field>
      <ButtonLink variant="ghost" href="/forgot-password" className="-mr-4 self-end">
        Forgot password?
      </ButtonLink>
      <Button type="submit" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </Button>
      <p className="text-center text-sm text-gray-text">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-semibold text-navy underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-sm">
          Sign up
        </Link>
      </p>
      <p className="text-center text-sm text-gray-text">
        Haven&apos;t confirmed your email?{" "}
        <Link href="/verify-email" className="underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-sm">
          Resend confirmation email
        </Link>
      </p>
    </form>
  );
}
