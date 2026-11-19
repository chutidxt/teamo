"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { withNotice } from "@/lib/notice";
import { toEnglishError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export async function submitApplication(projectId: string, _error: string | null, form: FormData): Promise<string | null> {
  await requireProfile();

  const positionId = form.get("position");
  const message = form.get("message");
  if (typeof positionId !== "string" || !isUuid(positionId) || !isUuid(projectId)) {
    return "Choose the position you want to apply for.";
  }
  if (typeof message !== "string") return "Check your introduction and try again.";

  const supabase = await createClient();
  const { data: position, error: lookupError } = await supabase.from("project_positions")
    .select("project_position_id")
    .eq("project_id", projectId).eq("project_position_id", positionId).maybeSingle();
  if (lookupError) return toEnglishError(lookupError);
  if (!position) return "This position is unavailable in this project. Refresh this page to try again.";

  const { error } = await supabase.rpc("submit_application", {
    p_project_position_id: positionId,
    p_message: message.trim(),
  });
  if (error) return toEnglishError(error);

  revalidatePath("/applications");
  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/manage`);
  redirect(withNotice("/applications", "application-sent"));
}
