"use server";

import { createClient } from "@/lib/supabase/server";
import { appUrl, validEmail, emailDeliveryFailed } from "@/lib/auth-email";
import { authError } from "@/lib/errors";

export type EmailState = { error?: string; message?: string };
async function sendAuthEmail(
  kind: "signup" | "recovery",
  _previous: EmailState,
  form: FormData,
): Promise<EmailState> {
  if (kind !== "signup" && kind !== "recovery")
    return { error: "Invalid request." };
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!validEmail(email)) return { error: "Enter a valid email address." };
  const supabase = await createClient();
  const redirectTo = `${appUrl()}/auth/callback${kind === "recovery" ? "?next=/reset-password" : ""}`;
  const { error } =
    kind === "signup"
      ? await supabase.auth.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: redirectTo },
        })
      : await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (
    error &&
    ["over_email_send_rate_limit", "over_request_rate_limit"].includes(
      error.code ?? "",
    )
  )
    return { error: authError(error) };
  if (emailDeliveryFailed(error))
    return { error: "We could not send the email. Please try again later." };
  // Do not disclose whether an account exists or has already been confirmed.
  return {
    message:
      kind === "signup"
        ? "If this account is waiting for confirmation, a new link has been sent. Check your inbox and junk folder."
        : "If this email has an account, a password reset link has been sent. Check your inbox and junk folder.",
  };
}

export async function resendConfirmation(
  previous: EmailState,
  form: FormData,
): Promise<EmailState> {
  return sendAuthEmail("signup", previous, form);
}

export async function sendPasswordReset(
  previous: EmailState,
  form: FormData,
): Promise<EmailState> {
  return sendAuthEmail("recovery", previous, form);
}
