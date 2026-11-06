"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { toThaiError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "../application-project";

export async function decideApplication(
  projectId: string,
  applicationId: string,
  _error: string | null,
  form: FormData,
): Promise<string | null> {
  const profile = await requireProfile();
  if (!isUuid(projectId) || !isUuid(applicationId)) return "ไม่พบใบสมัคร";

  const decision = form.get("decision");
  const reason = form.get("reason");
  if (decision !== "ACCEPTED" && decision !== "REJECTED") return "กรุณาเลือกผลการพิจารณา";
  const feedback = typeof reason === "string" ? reason.trim() : "";
  if (decision === "REJECTED" && !feedback) return "กรุณาระบุเหตุผลที่ไม่รับผู้สมัคร";

  const supabase = await createClient();
  const { data: owned, error: lookupError } = await supabase.from("applications")
    .select("application_id, project_positions!inner(projects!inner(created_by))")
    .eq("application_id", applicationId)
    .eq("project_id", projectId)
    .eq("project_positions.projects.created_by", profile.user_id)
    .maybeSingle();
  if (lookupError) return toThaiError(lookupError);
  if (!owned) return "ไม่พบใบสมัคร";

  const { error } = await supabase.rpc("decide_application", {
    p_application_id: applicationId,
    p_decision: decision,
    ...(decision === "REJECTED" ? { p_rejection_feedback: feedback } : {}),
  });
  if (error) return toThaiError(error);

  revalidatePath(`/projects/${projectId}/manage`);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/applications");
  revalidatePath("/my-projects");
  return null;
}
