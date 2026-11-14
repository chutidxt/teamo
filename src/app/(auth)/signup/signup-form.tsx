"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { describedById, Field, FormError, Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password";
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
    password.length > 0 && password.length < PASSWORD_MIN ? `รหัสผ่านต้องมีอย่างน้อย ${PASSWORD_MIN} ตัวอักษร` : undefined;
  const confirmError = confirm.length > 0 && confirm !== password ? "รหัสผ่านทั้งสองช่องไม่ตรงกัน" : undefined;
  const showPasswordError = (touched.password || submitted) && passwordError;
  const showConfirmError = (touched.confirm || submitted) && confirmError;
  // รหัสไม่ตรงกันให้ไฮไลต์ทั้งสองช่อง (ข้อความแสดงใต้ช่องยืนยันช่องเดียว)
  const passwordInvalid = Boolean(showPasswordError || showConfirmError);
  // ช่องที่มี error แสดงวงแดงด้านในตลอด ไม่ใช่เฉพาะตอนเลือกช่อง ทั้งสองช่องจึงดูเด่นเท่ากัน
  const invalidRing = "aria-invalid:ring-2 aria-invalid:ring-inset aria-invalid:ring-danger/20";

  if (state.sentTo) {
    return (
      <Card className="flex flex-col gap-2">
        <p className="font-semibold">เช็กอีเมลเพื่อยืนยันบัญชี</p>
        <p className="text-sm text-gray-text">
          ส่งลิงก์ยืนยันไปที่ <strong>{state.sentTo}</strong> แล้ว
          (ตอนพัฒนาบนเครื่อง เปิดดูอีเมลได้ที่ http://127.0.0.1:55324)
        </p>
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FormError message={state.error} />
      <Field label="Email" htmlFor="email" hint="ใช้อีเมลนักศึกษา มจธ. เท่านั้น">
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
        hint={`ความยาว ${PASSWORD_MIN}–${PASSWORD_MAX} ตัวอักษร`}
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
      <Field label="Confirm Password" htmlFor="confirm" error={showConfirmError || undefined}>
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
        {pending ? "กำลังสมัคร..." : "Continue"}
      </Button>
      <p className="text-center text-sm text-gray-text">
        มีบัญชีแล้ว?{" "}
        <Link href="/login" className="font-semibold text-navy underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
