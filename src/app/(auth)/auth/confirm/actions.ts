"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { confirmationType, validConfirmationToken } from "@/lib/auth-email";
export async function confirmEmail(form: FormData) {
  const type = confirmationType(form.get("type"));
  const token_hash = String(form.get("token_hash") ?? "");
  if (!type || !validConfirmationToken(token_hash)) redirect("/auth/error");
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash });
  if (error) redirect("/auth/error");
  redirect(type === "recovery" ? "/reset-password" : "/onboarding");
}
