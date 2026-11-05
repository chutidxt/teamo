"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { SKILL_LEVELS, type SkillLevel } from "@/types/app";

export type FormState = { error?: string };

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

/** Step 1: สร้างโปรไฟล์ (แถวในตาราง users) */
export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUser();
  const profile = {
    first_name: text(formData, "first_name"),
    last_name: text(formData, "last_name"),
    student_id: text(formData, "student_id"),
    department_id: text(formData, "department_id"),
    bio: text(formData, "bio") || null,
    contact_info: text(formData, "contact_info") || null,
  };
  if (!profile.first_name || !profile.last_name || !profile.student_id || !profile.department_id) {
    return { error: "กรุณากรอกชื่อ นามสกุล รหัสนักศึกษา และภาควิชา" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("users").insert({ user_id: userId, ...profile });
  if (error) {
    if (error.code === "23505") return { error: "รหัสนักศึกษานี้ถูกใช้ไปแล้ว" };
    return { error: "บันทึกโปรไฟล์ไม่สำเร็จ กรุณาลองใหม่" };
  }
  redirect("/onboarding/skills");
}

export async function saveSkills(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUser();
  const rows = [...formData.entries()]
    .filter(([key, value]) => key.startsWith("skill:") && SKILL_LEVELS.includes(value as SkillLevel))
    .map(([key, value]) => ({ user_id: userId, skill_id: key.slice("skill:".length), skill_level: String(value) }));

  if (rows.length === 0) return { error: "เลือกอย่างน้อย 1 Skill" };

  const supabase = await createClient();
  const { error: deleteError } = await supabase.from("user_skills").delete().eq("user_id", userId);
  const { error } = deleteError ? { error: deleteError } : await supabase.from("user_skills").insert(rows);
  if (error) return { error: "บันทึก Skill ไม่สำเร็จ กรุณาลองใหม่" };

  redirect("/");
}
