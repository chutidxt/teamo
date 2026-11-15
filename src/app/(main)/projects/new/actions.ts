"use server";

import { revalidatePath } from "next/cache";
import { RedirectType, redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { bangkokToday } from "@/lib/dates";
import { toEnglishError } from "@/lib/errors";
import { validateProject, type FieldErrors } from "@/lib/project-validation";
import { finishImage, prepareImage, undoPreparedImage } from "@/lib/storage/image-field";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export type FormState = { error?: string; fieldErrors?: FieldErrors };

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const optional = (formData: FormData, key: string) => text(formData, key) || undefined;

type Position = { position_id: string; required_count: number; skill_ids: string[] };

function parsePositions(raw: string): Position[] | null {
  try {
    const list: unknown = JSON.parse(raw || "[]");
    if (!Array.isArray(list)) return null;
    const positions: Position[] = [];
    for (const item of list) {
      const { position_id, required_count, skill_ids } = item ?? {};
      if (typeof position_id !== "string" || !isUuid(position_id)) return null;
      if (!Number.isInteger(required_count) || required_count < 1) return null;
      if (!Array.isArray(skill_ids) || !skill_ids.every((id) => typeof id === "string" && isUuid(id))) return null;
      positions.push({ position_id, required_count, skill_ids: [...new Set(skill_ids as string[])] });
    }
    return new Set(positions.map((p) => p.position_id)).size === positions.length ? positions : null;
  } catch {
    return null;
  }
}

export async function createProject(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireProfile();

  const typeId = text(formData, "project_type_id");
  const ownerPositionId = text(formData, "owner_position_id");
  const maxMembers = text(formData, "max_members") === "" ? NaN : Number(text(formData, "max_members"));
  const deadline = text(formData, "deadline");
  const eventDate = text(formData, "event_date");
  const eventUrl = text(formData, "event_url");

  const positions = parsePositions(String(formData.get("positions") ?? ""));
  if (!positions) return { error: "Check the positions you picked and try again." };
  const ownerRow = positions.some((p) => p.position_id === ownerPositionId);
  const plannedSeats = positions.reduce((sum, p) => sum + p.required_count, 0) + (ownerRow || !isUuid(ownerPositionId) ? 0 : 1);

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
    ownerPositionId: isUuid(ownerPositionId) ? ownerPositionId : "",
    plannedSeats,
    today: bangkokToday(),
  });
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const image = await prepareImage(formData, "image", null);
  if ("error" in image) return { error: image.error };

  const supabase = await createClient();
  const { data: projectId, error } = await supabase.rpc("create_project", {
    p_title: text(formData, "title"),
    p_project_type_id: typeId,
    p_max_members: maxMembers,
    p_owner_position_id: ownerPositionId,
    p_positions: positions,
    p_description: text(formData, "description"),
    p_deadline: deadline || undefined,
    p_image_url: image.url ?? undefined,
    p_event_name: optional(formData, "event_name"),
    p_event_description: optional(formData, "event_description"),
    p_organizer: optional(formData, "organizer"),
    p_event_date: eventDate || undefined,
    p_event_location: optional(formData, "event_location"),
    p_prize: optional(formData, "prize"),
    p_event_url: eventUrl || undefined,
  });

  if (error || !projectId) {
    await undoPreparedImage(image);
    return { error: toEnglishError(error) || "Something went wrong. Please try again." };
  }

  await finishImage(image, null, "project");
  revalidatePath("/my-projects");
  revalidatePath("/explore");
  redirect(`/projects/${projectId}`, RedirectType.replace);
}
