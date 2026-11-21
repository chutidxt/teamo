"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { validateContactInfoText } from "@/lib/contact-info";
import { nameError, tidyName } from "@/lib/profile-validation";
import { readSkills } from "@/lib/skill-form-data";
import { finishImage, prepareImage, undoPreparedImage } from "@/lib/storage/image-field";
import { createClient } from "@/lib/supabase/server";
import { withNotice } from "@/lib/notice";
import { isUuid } from "@/lib/validation";

export type FormState = { error?: string; saved?: boolean };

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) redirect(withNotice("/account", "logout-failed"));
  redirect("/login");
}

/** บันทึกโปรไฟล์และ Skill จากหน้า My Account (รหัสนักศึกษาแก้ไม่ได้ จึงไม่อ่านจากฟอร์ม) */
export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await requireProfile();

  const values = {
    first_name: tidyName(text(formData, "first_name")),
    last_name: tidyName(text(formData, "last_name")),
    department_id: text(formData, "department_id"),
    bio: text(formData, "bio") || null,
    contact_info: text(formData, "contact_info") || null,
  };
  if (!values.first_name || !values.last_name || !values.department_id) {
    return { error: "Enter your first name, last name and department." };
  }
  // กติกาชื่อเดียวกับตอนสมัคร
  const nameInvalid = nameError(values.first_name, "first name") ?? nameError(values.last_name, "last name");
  if (nameInvalid) return { error: nameInvalid };
  if (!isUuid(values.department_id)) return { error: "Select a department from the list." };
  if ((values.bio ?? "").length > 500) return { error: "Keep your bio to 500 characters or fewer." };
  const contactInvalid = validateContactInfoText(values.contact_info ?? "");
  if (contactInvalid) return { error: contactInvalid };

  // ต้องเหลือ Skill อย่างน้อย 1 อัน (RPC set_my_skills ก็ไม่รับรายการว่างเช่นกัน)
  const skills = readSkills(formData);
  if (skills.length === 0) return { error: "Choose at least one skill." };
  if (skills.some((s) => !isUuid(s.skill_id))) return { error: "Select skills from the list." };

  const supabase = await createClient();
  const { data: currentSkills, error: skillsReadError } = await supabase
    .from("user_skills")
    .select("skill_id, skill_level")
    .eq("user_id", profile.user_id);
  if (skillsReadError) return { error: "Could not save your profile. Please try again." };
  const currentLevels = new Map((currentSkills ?? []).map((s) => [s.skill_id, s.skill_level]));
  const skillsChanged =
    skills.length !== currentLevels.size || skills.some((s) => currentLevels.get(s.skill_id) !== s.skill_level);

  const image = await prepareImage(formData, "profile_image", profile.profile_image_url);
  if ("error" in image) return { error: image.error };

  const { data, error } = await supabase
    .from("users")
    .update({ ...values, profile_image_url: image.url })
    .eq("user_id", profile.user_id)
    .select("user_id");

  if (error || !data?.length) {
    await undoPreparedImage(image);
    return { error: "Could not save your profile. Please try again." };
  }

  await finishImage(image, profile.profile_image_url, "profile");
  revalidatePath("/", "layout");

  // โปรไฟล์และ Skill อยู่คนละตาราง: บันทึกโปรไฟล์ก่อน แล้วเขียน Skill เฉพาะเมื่อมีการเปลี่ยน
  if (skillsChanged) {
    const { error: skillsError } = await supabase.rpc("set_my_skills", { p_skills: skills });
    if (skillsError) {
      return { error: "Your profile was saved, but your skills could not be updated. Please try again." };
    }
  }

  return { saved: true };
}
