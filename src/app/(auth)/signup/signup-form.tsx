"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FormError, Input } from "@/components/ui/field";
import { signUp, type SignUpState } from "./actions";

export function SignUpForm() {
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUp, {});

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

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormError message={state.error} />
      <Field label="Email" htmlFor="email" hint="ใช้อีเมล @kmutt.ac.th เท่านั้น">
        <Input id="email" name="email" type="email" placeholder="name.surname@kmutt.ac.th" autoComplete="email" required />
      </Field>
      <Field label="Password" htmlFor="password" hint="อย่างน้อย 8 ตัวอักษร">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Field label="Confirm Password" htmlFor="confirm">
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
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
