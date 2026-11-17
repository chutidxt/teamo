"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { describedById, Field, FormError, Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import { signUp, type SignUpState } from "./actions";

export function SignUpForm() {
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUp, {});
  // เก็บค่าไว้ใน state เพื่อให้ข้อมูลยังอยู่เมื่อสมัครไม่สำเร็จ
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState({ password: false, confirm: false });
  const [submitted, setSubmitted] = useState(false);

  const passwordError =
    password.length > 0 && password.length < PASSWORD_MIN ? `Password must be at least ${PASSWORD_MIN} characters.` : undefined;
  const confirmError = confirm.length > 0 && confirm !== password ? "Passwords do not match." : undefined;
  const showPasswordError = (touched.password || submitted) && passwordError;
  const showConfirmError = (touched.confirm || submitted) && confirmError;
  // รหัสไม่ตรงกันให้ไฮไลต์ทั้งสองช่อง (ข้อความแสดงใต้ช่องยืนยันช่องเดียว)
  const passwordInvalid = Boolean(showPasswordError || showConfirmError);
  // ช่องที่มี error แสดงวงแดงด้านในตลอด ไม่ใช่เฉพาะตอนเลือกช่อง ทั้งสองช่องจึงดูเด่นเท่ากัน
  const invalidRing = "aria-invalid:ring-2 aria-invalid:ring-inset aria-invalid:ring-danger/20";

  // เตือนก่อนออกจากหน้าเมื่อกรอกไปแล้ว (แบบเดียวกับ create project); ส่งอีเมลสำเร็จแล้วไม่ต้องเตือน
  const dirty = !state.sentTo && Boolean(email || password || confirm);
  const { dialog: leaveDialog } = useLeaveGuard({
    dirty,
    href: "/login",
    title: "Leave sign up?",
    description: "Everything you entered will be lost.",
    confirmLabel: "Leave",
    cancelLabel: "Keep editing",
  });

  if (state.sentTo) {
    return (
      <Card className="flex flex-col gap-2">
        <p className="font-semibold" role="status">Check your email to confirm your account</p>
        <p className="text-sm text-gray-text">
          If this address can be registered, a confirmation link will be sent to <strong>{state.sentTo}</strong>. Check your inbox and junk folder.
        </p>
        <Link href="/verify-email" className="text-sm underline">Resend confirmation email</Link>
        <Link href="/login" className="text-sm underline">Back to log in</Link>
      </Card>
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    // ส่งเองแทน <form action> เพื่อไม่ให้ React ล้างค่าในฟอร์มหลังส่ง
    e.preventDefault();
    setSubmitted(true);
    if (passwordError || confirmError) {
      document.getElementById(passwordError ? "password" : "confirm")?.focus();
      return;
    }
    const formData = new FormData(e.currentTarget);
    startTransition(() => action(formData));
  }

  return (
    <form action={action} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FormError message={state.error} />
      <Field label="Email" htmlFor="email" required hint="Use your KMUTT student email.">
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="name.surname@kmutt.ac.th"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field
        label="Password"
        htmlFor="password"
        required
        hint={`${PASSWORD_MIN}–${PASSWORD_MAX} characters`}
        error={showPasswordError || undefined}
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          maxLength={PASSWORD_MAX}
          value={password}
          onValueChange={setPassword}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          aria-invalid={passwordInvalid || undefined}
          className={invalidRing}
          aria-describedby={describedById("password")}
        />
      </Field>
      <Field label="Confirm Password" htmlFor="confirm" required error={showConfirmError || undefined}>
        <PasswordInput
          id="confirm"
          name="confirm"
          autoComplete="new-password"
          required
          maxLength={PASSWORD_MAX}
          value={confirm}
          onValueChange={setConfirm}
          onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
          aria-invalid={showConfirmError ? true : undefined}
          className={invalidRing}
          aria-describedby={describedById("confirm")}
        />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Signing up..." : "Continue"}
      </Button>
      <p className="text-center text-sm text-gray-text">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-navy underline">
          Log in
        </Link>
      </p>
      {leaveDialog}
    </form>
  );
}
