"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { toEnglishError } from "@/lib/errors";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password";

export type SignUpState = { error?: string; sentTo?: string };

export async function signUp(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < PASSWORD_MIN) return { error: `Password must be at least ${PASSWORD_MIN} characters.` };
  if (password.length > PASSWORD_MAX) return { error: `Password must be ${PASSWORD_MAX} characters or fewer.` };
  if (password !== confirm) return { error: "Passwords do not match." };

  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) {
    if (error.message === "EMAIL_DOMAIN_NOT_ALLOWED") return { error: toEnglishError(error) };
    if (error.code === "user_already_exists") return { error: "This email is already registered. Try logging in." };
    return { error: "Could not sign you up. Please try again." };
  }
  return { sentTo: email };
}
