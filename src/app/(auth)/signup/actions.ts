"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { toEnglishError } from "@/lib/errors";
import { confirmationRedirect } from "@/lib/auth-urls";
import { rememberPendingEmail } from "@/lib/pending-email";

export type SignUpState = { error?: string };

export async function signUp(
  _prev: SignUpState,
  formData: FormData,
): Promise<SignUpState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: toEnglishError({ message: "INVALID_EMAIL" }) };
  if (password.length < 8)
    return { error: toEnglishError({ message: "PASSWORD_TOO_SHORT" }) };
  if (password !== confirm)
    return { error: toEnglishError({ message: "PASSWORD_MISMATCH" }) };

  const emailRedirectTo = confirmationRedirect();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: { email_template_version: "teamo-confirm-v1" },
    },
  });

  if (error && error.code !== "user_already_exists") {
    const key = error.message.includes("EMAIL_DOMAIN_NOT_ALLOWED")
      ? "EMAIL_DOMAIN_NOT_ALLOWED"
      : [
            "over_email_send_rate_limit",
            "over_request_rate_limit",
            "email_send_rate_limit",
          ].includes(error.code ?? "")
        ? "EMAIL_RATE_LIMIT"
        : "EMAIL_SEND_FAILED";
    return { error: toEnglishError({ message: key }) };
  }
  if (data.session) {
    await supabase.auth.signOut();
    return {
      error: toEnglishError({ message: "EMAIL_CONFIRMATION_DISABLED" }),
    };
  }
  await rememberPendingEmail(email);
  redirect("/auth/verify");
}
