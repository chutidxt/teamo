"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { toThaiError } from "@/lib/errors";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password";

export type SignUpState = { error?: string; sentTo?: string };

export async function signUp(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < PASSWORD_MIN) return { error: `รหัสผ่านต้องมีอย่างน้อย ${PASSWORD_MIN} ตัวอักษร` };
  if (password.length > PASSWORD_MAX) return { error: `รหัสผ่านต้องไม่เกิน ${PASSWORD_MAX} ตัวอักษร` };
  if (password !== confirm) return { error: "รหัสผ่านทั้งสองช่องไม่ตรงกัน" };

  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) {
    if (error.message === "EMAIL_DOMAIN_NOT_ALLOWED") return { error: toThaiError(error) };
    if (error.code === "user_already_exists") return { error: "อีเมลนี้สมัครไว้แล้ว ลอง Log in ดูนะ" };
    return { error: "สมัครไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }
  return { sentTo: email };
}
