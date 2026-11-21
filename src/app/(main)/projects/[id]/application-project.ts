import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export async function loadApplicationProject(id: string) {
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [project, positions] = await Promise.all([
    supabase.from("project_summaries")
      .select("title, description, image_url, created_by, project_status, is_past_deadline, type_name, deadline, event_date, event_name, event_description, organizer, event_location, prize, event_url, max_members")
      .eq("project_id", id).maybeSingle(),
    supabase.from("position_availability")
      .select("project_position_id, position_name, position_status, remaining_count, required_count, accepted_count")
      .eq("project_id", id).order("position_name"),
  ]);

  if (project.error || positions.error) return null;
  if (!project.data) notFound();

  return { project: project.data, positions: positions.data };
}
