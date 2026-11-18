"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

import { authError } from "@/lib/errors";
import { appUrl, validEmail } from "@/lib/auth-email";

export type FormState = { error?: string };

export async function logInWithMicrosoft(): Promise<FormState> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "azure",
    options: {
      scopes: "email",
      redirectTo: `${appUrl()}/auth/callback`,
      skipBrowserRedirect: true,
    },
  });
  if (error || !data.url) return { error: authError(error ?? {}) };
  redirect(data.url);
}

export async function logIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!validEmail(email) || !password || password.length > 128) return { error: "Enter a valid email and password." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { error: authError(error) };
  redirect("/");
}
