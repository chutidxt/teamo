"use server";
import { createClient } from "@/lib/supabase/server";
import { appUrl, validEmail } from "@/lib/auth-email";
import { passwordError } from "@/lib/password";
import { authError } from "@/lib/errors";
export type SignUpState = { error?: string; sentTo?: string };
export async function signUp(
  _prev: SignUpState,
  form: FormData,
): Promise<SignUpState> {
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!validEmail(email)) return { error: "Enter a valid email address." };
  const validation = passwordError(password, String(form.get("confirm") ?? ""));
  if (validation) return { error: validation };
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: appUrl() + "/auth/callback" },
  });
  if (error) return { error: authError(error) };
  return { sentTo: email };
}
