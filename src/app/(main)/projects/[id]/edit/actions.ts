"use server";

import { revalidatePath } from "next/cache";
import { RedirectType, redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { withNotice } from "@/lib/notice";
import { bangkokToday } from "@/lib/dates";
import { toEnglishError } from "@/lib/errors";
import { editBack, parseOrigin, type ProjectOrigin } from "@/lib/project-origin";
import { optional, parsePositions, text, withoutOwnerSkills } from "@/lib/project-form-data";
import { validateProject, type FormState } from "@/lib/project-validation";
import { finishImage, prepareImage, undoPreparedImage } from "@/lib/storage/image-field";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export async function editProject(projectId: string, prev: FormState, formData: FormData): Promise<FormState> {
  return save(projectId, null, prev, formData);
}

export async function editProjectFrom(projectId: string, from: string | null, prev: FormState, formData: FormData): Promise<FormState> {
  return save(projectId, parseOrigin(from), prev, formData);
}

async function save(projectId: string, from: ProjectOrigin | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const { user_id: userId } = await requireProfile();
  if (!isUuid(projectId)) return { error: "This project is unavailable." };

  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("created_by, image_url, event_date, deadline, project_status, event_description")
    .eq("project_id", projectId)
    .maybeSingle();
  if (!project || project.created_by !== userId) return { error: "Only the project owner can edit this project." };

  const { data: ownerApplication } = await supabase
    .from("applications")
    .select("project_positions!inner(position_id)")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .eq("application_status", "ACCEPTED")
    .maybeSingle();
  const ownerPositionId = ownerApplication?.project_positions.position_id ?? "";

  const typeId = text(formData, "project_type_id");
  const maxMembers = text(formData, "max_members") === "" ? NaN : Number(text(formData, "max_members"));
  const deadline = text(formData, "deadline");
  const eventDate = text(formData, "event_date");
  const eventUrl = text(formData, "event_url");

  const positions = parsePositions(String(formData.get("positions") ?? ""));
  if (!positions) return { error: "Check the positions you picked and try again." };
  if (!positions.some((p) => p.position_id === ownerPositionId)) return { error: "Your own position has to stay on the team." };

  const switchable = project.project_status === "OPEN" || project.project_status === "CLOSED";
  const requested = text(formData, "project_status");
  if (switchable && requested !== "OPEN" && requested !== "CLOSED") return { error: "Check your information and try again." };
  const status = switchable ? requested : project.project_status;

  const fieldErrors = validateProject({
    title: text(formData, "title"),
    typeId: isUuid(typeId) ? typeId : "",
    description: text(formData, "description"),
    eventUrl,
    eventName: text(formData, "event_name"),
    organizer: text(formData, "organizer"),
    eventDate,
    prize: text(formData, "prize"),
    eventLocation: text(formData, "event_location"),
    maxMembers,
    deadline,
    ownerPositionId,
    plannedSeats: positions.reduce((sum, p) => sum + p.required_count, 0),
    today: bangkokToday(),
    savedEventDate: project.event_date ?? "",
    savedDeadline: project.deadline ?? "",
    accepting: switchable ? requested === "OPEN" : undefined,
  });
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const image = await prepareImage(formData, "image", project.image_url);
  if ("error" in image) return { error: image.error };

  const { error } = await supabase.rpc("update_project", {
    p_project_id: projectId,
    p_title: text(formData, "title"),
    p_project_type_id: typeId,
    p_max_members: maxMembers,
    p_positions: withoutOwnerSkills(positions, ownerPositionId),
    p_project_status: status,
    p_description: text(formData, "description"),
    p_deadline: deadline || undefined,
    p_image_url: image.url ?? undefined,
    p_event_name: optional(formData, "event_name"),
    // The editor has no description field; retain it unless the event section was removed.
    p_event_description: formData.has("event_name") ? project.event_description ?? undefined : undefined,
    p_organizer: optional(formData, "organizer"),
    p_event_date: eventDate || undefined,
    p_event_location: optional(formData, "event_location"),
    p_prize: optional(formData, "prize"),
    p_event_url: eventUrl || undefined,
  });

  if (error) {
    await undoPreparedImage(image);
    return { error: toEnglishError(error) };
  }

  await finishImage(image, project.image_url, "project");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/manage`);
  revalidatePath("/");
  revalidatePath("/my-projects");
  revalidatePath("/applications");
  revalidatePath("/explore");
  redirect(withNotice(editBack(projectId, from).href, "project-updated"), RedirectType.replace);
}
