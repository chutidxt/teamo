"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { passwordError } from "@/lib/auth-email";
import { authError } from "@/lib/errors";
export type ResetState = { error?: string };
export async function resetPassword(
  _previous: ResetState,
  form: FormData,
): Promise<ResetState> {
  const password = String(form.get("password") ?? "");
  const error = passwordError(password, String(form.get("confirm") ?? ""));
  if (error) return { error };
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user)
    return {
      error: "Your session has expired. Request a new password reset link.",
    };
  const { error: updateError } = await supabase.auth.updateUser({ password });
  if (updateError) return { error: authError(updateError) };
  const { error: signOutError } = await supabase.auth.signOut();
  if (signOutError)
    return {
      error: "Your password was changed. Please log out and log in again.",
    };
  redirect("/login?password=updated");
}
