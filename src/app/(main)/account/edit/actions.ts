"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { validateContactInfoText } from "@/lib/contact-info";
import { finishImage, prepareImage, undoPreparedImage } from "@/lib/storage/image-field";

export type FormState = { error?: string; saved?: boolean };

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await requireProfile();

  const values = {
    first_name: text(formData, "first_name"),
    last_name: text(formData, "last_name"),
    department_id: text(formData, "department_id"),
    bio: text(formData, "bio") || null,
    contact_info: text(formData, "contact_info") || null,
  };
  if (!values.first_name || !values.last_name || !values.department_id) {
    return { error: "Enter your first name, last name and department." };
  }
  const contactInvalid = validateContactInfoText(values.contact_info ?? "");
  if (contactInvalid) return { error: contactInvalid };

  const image = await prepareImage(formData, "profile_image", profile.profile_image_url);
  if ("error" in image) return { error: image.error };

  const supabase = await createClient();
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
  return { saved: true };
}
