import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** id ของคนที่ login อยู่ หรือ null */
export const getCurrentUserId = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
});

/** โปรไฟล์ของคนที่ login อยู่ (null ถ้ายังไม่ได้กรอกโปรไฟล์) */
export const getMyProfile = cache(async () => {
  const userId = await getCurrentUserId();
  if (!userId) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("users").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Could not load your profile.");
  return data;
});

/** มี Skill อย่างน้อย 1 อันหรือยัง */
export const hasSkills = cache(async (): Promise<boolean> => {
  const userId = await getCurrentUserId();
  if (!userId) return false;
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("user_skills")
    .select("skill_id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (error) throw new Error("Could not load your skills.");
  return (count ?? 0) > 0;
});

/** ใช้ในหน้าที่ต้อง login แต่ยังไม่ต้องมีโปรไฟล์ (หน้า onboarding) */
export async function requireUser() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");
  return userId;
}

/** ใช้ในหน้าหลักทั้งหมด: ต้อง login, กรอกโปรไฟล์ และเลือก Skill แล้ว */
export async function requireProfile() {
  await requireUser();
  const profile = await getMyProfile();
  if (!profile) redirect("/onboarding");
  if (!(await hasSkills())) redirect("/onboarding/skills");
  return profile;
}
