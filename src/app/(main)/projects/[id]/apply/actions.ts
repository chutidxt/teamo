"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { toThaiError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "../application-project";

export async function submitApplication(projectId: string, _error: string | null, form: FormData): Promise<string | null> {
  await requireProfile();

  const positionId = form.get("position");
  const message = form.get("message");
  if (typeof positionId !== "string" || !isUuid(positionId) || !isUuid(projectId)) {
    return "กรุณาเลือกตำแหน่งที่ต้องการสมัคร";
  }
  if (typeof message !== "string") return "กรุณาตรวจสอบข้อความแนะนำตัว";

  const supabase = await createClient();
  const { data: position, error: lookupError } = await supabase.from("project_positions")
    .select("project_position_id")
    .eq("project_id", projectId).eq("project_position_id", positionId).maybeSingle();
  if (lookupError) return toThaiError(lookupError);
  if (!position) return "ไม่พบตำแหน่งนี้ในโปรเจกต์";

  const { error } = await supabase.rpc("submit_application", {
    p_project_position_id: positionId,
    p_message: message.trim(),
  });
  if (error) return toThaiError(error);

  revalidatePath("/applications");
  redirect("/applications");
}
