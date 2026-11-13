"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verificationToken } from "@/lib/auth-urls";
import { PENDING_EMAIL } from "@/lib/pending-email";
export async function confirmEmail() {
  const jar = await cookies();
  const hash = jar.get("teamo-email-token")?.value;
  jar.set("teamo-email-token", "", { path: "/auth", maxAge: 0 });
  if (!verificationToken(hash ?? null)) redirect("/auth/verification-error");
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: hash!,
    type: "email",
  });
  if (error) redirect("/auth/verification-error");
  jar.delete(PENDING_EMAIL);
  redirect("/onboarding");
}
