import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export function isUuid(value: string) {
  return /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value);
}

export async function loadApplicationProject(id: string) {
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [project, positions] = await Promise.all([
    supabase.from("project_summaries")
      .select("title, description, created_by, project_status, is_past_deadline, type_name, deadline, max_members")
      .eq("project_id", id).maybeSingle(),
    supabase.from("position_availability")
      .select("project_position_id, position_name, position_status, remaining_count, required_count, accepted_count")
      .eq("project_id", id).order("position_name"),
  ]);

  if (project.error || positions.error) return null;
  if (!project.data) notFound();

  return { project: project.data, positions: positions.data };
}

export function isOpenPosition(position: { position_status: string | null; remaining_count: number | null }) {
  return position.position_status === "OPEN" && (position.remaining_count ?? 0) > 0;
}
