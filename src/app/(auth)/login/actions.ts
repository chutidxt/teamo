"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { toEnglishError } from "@/lib/errors";
import { rememberPendingEmail } from "@/lib/pending-email";

export type FormState = { error?: string };

export async function logIn(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      await rememberPendingEmail(email);
      redirect("/auth/verify");
    }
    return { error: toEnglishError({ message: "INVALID_CREDENTIALS" }) };
  }
  redirect("/");
}
