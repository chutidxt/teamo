"use server";

import { RedirectType, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { SKILL_LEVELS, type SkillLevel } from "@/types/app";
import { nameError, studentIdError, tidyName } from "@/lib/profile-validation";
import { isUuid } from "@/lib/validation";
import { validateContactInfoText } from "@/lib/contact-info";

export type FormState = { error?: string };

export type ProfileFormState = {
  error?: string;
  /** error ของช่องรหัสนักศึกษา พร้อมรหัสที่ส่งมา เพื่อแสดงเฉพาะตอนยังไม่ได้แก้ */
  studentIdError?: { message: string; studentId: string };
};

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

//สร้างโปรไฟล์
export async function saveProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const userId = await requireUser();
  const profile = {
    first_name: tidyName(text(formData, "first_name")),
    last_name: tidyName(text(formData, "last_name")),
    student_id: text(formData, "student_id"),
    department_id: text(formData, "department_id"),
    bio: text(formData, "bio") || null,
    contact_info: text(formData, "contact_info") || null,
  };
  if (!profile.first_name || !profile.last_name || !profile.student_id || !profile.department_id) {
    return { error: "Enter your first name, last name, student ID and department." };
  }
  const invalid = nameError(profile.first_name, "first name") ?? nameError(profile.last_name, "last name");
  if (invalid) return { error: invalid };
  const idInvalid = studentIdError(profile.student_id);
  if (idInvalid) return { studentIdError: { message: idInvalid, studentId: profile.student_id } };
  if (!isUuid(profile.department_id)) return { error: "Select a department from the list." };
  const contactInvalid = validateContactInfoText(profile.contact_info ?? "");
  if (contactInvalid) return { error: contactInvalid };

  const supabase = await createClient();
  const { error } = await supabase.from("users").insert({ user_id: userId, ...profile });
  if (error) {
    if (error.code === "23505") {
      return { studentIdError: { message: "This student ID is already in use.", studentId: profile.student_id } };
    }
    return { error: "Could not save your profile. Please try again." };
  }
  // ฟอร์มมี leave guard ที่เพิ่ม history entry ไว้ จึงใช้ replace (แบบเดียวกับ create project)
  redirect("/onboarding/skills", RedirectType.replace);
}

//เลือก Skill และระดับ (อย่างน้อย 1 Skill)
export async function saveSkills(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const skills = [...formData.entries()]
    .filter(([key, value]) => key.startsWith("skill:") && SKILL_LEVELS.includes(value as SkillLevel))
    .map(([key, value]) => ({ skill_id: key.slice("skill:".length), skill_level: String(value) }));

  if (skills.length === 0) return { error: "Choose at least one skill." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_my_skills", { p_skills: skills });
  if (error) return { error: "Could not save your skills. Please try again." };

  redirect("/", RedirectType.replace);
}
