import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/env";
import { safeNext } from "./validation";

export const currentUser = cache(async () => {
  if (!isConfigured()) return null;
  const db = await createClient();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return null;
  const { data: profile, error: profileError } = await db
    .from("users")
    .select("*")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (profileError) throw new Error("ไม่สามารถโหลดโปรไฟล์ได้ กรุณาลองอีกครั้ง");
  return { user: data.user, profile };
});

export async function requireUser(next = "/projects", profileRequired = true) {
  if (!isConfigured()) redirect("/setup");
  const account = await currentUser();
  if (!account) redirect(`/login?next=${encodeURIComponent(safeNext(next))}`);
  if (profileRequired && !account.profile) redirect("/profile/edit");
  return account;
}
