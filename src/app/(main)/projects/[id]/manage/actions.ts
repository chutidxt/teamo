"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { toEnglishError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

function decisionError(error: { message: string }) {
  switch (error.message) {
    case "APPLICATION_NOT_PENDING": return "This application has already been processed. Refresh to see its latest status.";
    case "POSITION_FULL": return "This position is full. Refresh to see the latest availability.";
    case "PROJECT_NOT_OPEN": return "This project has ended and no longer accepts decisions.";
    case "NOT_FOUND": return "Application not found or you do not have permission to review it.";
    default: return "Could not save your decision. Please try again.";
  }
}

export async function decideApplication(
  projectId: string,
  applicationId: string,
  _error: string | null,
  form: FormData,
): Promise<string | null> {
  const profile = await requireProfile();
  if (!isUuid(projectId) || !isUuid(applicationId)) return "Application not found. Refresh this page to try again.";

  const decision = form.get("decision");
  const reason = form.get("reason");
  if (decision !== "ACCEPTED" && decision !== "REJECTED") return "Choose whether to accept or reject this application.";
  const feedback = typeof reason === "string" ? reason.trim() : "";
  if (decision === "REJECTED" && !feedback) return "Enter feedback before rejecting this application.";

  const supabase = await createClient();
  const { data: owned, error: lookupError } = await supabase.from("applications")
    .select("application_id, project_positions!inner(projects!inner(created_by))")
    .eq("application_id", applicationId)
    .eq("project_id", projectId)
    .eq("project_positions.projects.created_by", profile.user_id)
    .maybeSingle();
  if (lookupError) return decisionError(lookupError);
  if (!owned) return "Application not found or you do not have permission to review it.";

  const { error } = await supabase.rpc("decide_application", {
    p_application_id: applicationId,
    p_decision: decision,
    ...(decision === "REJECTED" ? { p_rejection_feedback: feedback } : {}),
  });
  if (error) return decisionError(error);

  revalidatePath(`/projects/${projectId}/manage`);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/applications");
  revalidatePath("/my-projects");
  return null;
}

const STATUSES = ["OPEN", "CLOSED", "COMPLETED", "CANCELLED"];

export async function setProjectStatus(projectId: string, _error: string | null, form: FormData): Promise<string | null> {
  await requireProfile();
  if (!isUuid(projectId)) return "This project is unavailable. Refresh this page to try again.";
  const status = form.get("status");
  if (typeof status !== "string" || !STATUSES.includes(status)) return "Check your information and try again.";

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_project_status", { p_project_id: projectId, p_status: status });
  if (error) return toEnglishError(error);

  revalidatePath(`/projects/${projectId}/manage`);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/my-projects");
  revalidatePath("/applications");
  revalidatePath("/explore");
  return null;
}
