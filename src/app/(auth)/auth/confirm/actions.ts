"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import {
  pendingConfirmation,
  CONFIRMATION_COOKIE,
} from "@/lib/auth-confirmation";
export async function confirmEmail() {
  const pending = await pendingConfirmation();
  (await cookies()).set(CONFIRMATION_COOKIE, "", { path: "/auth", maxAge: 0 });
  if (!pending) redirect("/auth/error");
  const { type, token: token_hash } = pending;
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash });
  if (error) redirect("/auth/error");
  redirect(type === "recovery" ? "/reset-password" : "/onboarding");
}
