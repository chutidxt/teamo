"use server";
import { createClient } from "@/lib/supabase/server";
import { confirmationRedirect } from "@/lib/auth-urls";
import { rememberPendingEmail } from "@/lib/pending-email";
import { toEnglishError } from "@/lib/errors";

export type ResendState = { error?: string; sentAt?: number };
export async function resendConfirmation(
  _previous: ResendState,
  form: FormData,
): Promise<ResendState> {
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: toEnglishError({ message: "INVALID_EMAIL" }) };
  const emailRedirectTo = confirmationRedirect();
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo },
  });
  if (
    error &&
    !["user_not_found", "email_not_confirmed"].includes(error.code ?? "")
  ) {
    const limited = [
      "over_email_send_rate_limit",
      "over_request_rate_limit",
      "email_send_rate_limit",
    ].includes(error.code ?? "");
    return {
      error: toEnglishError({
        message: limited ? "EMAIL_RATE_LIMIT" : "EMAIL_SEND_FAILED",
      }),
    };
  }
  await rememberPendingEmail(email);
  return { sentAt: Date.now() };
}
