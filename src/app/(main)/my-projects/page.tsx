import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProjectsList } from "./projects-list";

export default async function MyProjectsPage() {
  const userId = await requireUser();
  const supabase = await createClient();
  const memberships = await supabase.from("project_members")
    .select("project_id, position_name, is_owner")
    .eq("user_id", userId);
  const byProject = new Map(memberships.data?.flatMap((membership) =>
    membership.project_id ? [[membership.project_id, membership] as const] : [],
  ));
  const ids = [...byProject.keys()];
  const [projects, availability] = ids.length ? await Promise.all([
    supabase.from("project_summaries")
      .select("project_id, title, project_status, type_name, max_members, is_past_deadline")
      .in("project_id", ids)
      .order("created_at", { ascending: false }).order("project_id"),
    supabase.from("position_availability")
      .select("project_id, position_status, remaining_count, accepted_count")
      .in("project_id", ids),
  ]) : [null, null];

  if (memberships.error || projects?.error || availability?.error) {
    return <section className="flex flex-col gap-6"><h1 className="text-3xl font-bold">My Projects</h1><Card role="alert">Could not load your projects. Refresh this page to try again.</Card></section>;
  }

  return <ProjectsList projects={(projects?.data ?? []).flatMap((project) => {
    if (!project.project_id) return [];
    const membership = byProject.get(project.project_id);
    const positions = availability?.data?.filter((position) => position.project_id === project.project_id) ?? [];
    const open = positions.some((position) => position.position_status === "OPEN" && (position.remaining_count ?? 0) > 0);
    const filled = positions.length > 0 && positions.every((position) => (position.remaining_count ?? 0) === 0);
    const status = project.project_status === "OPEN" && project.is_past_deadline ? "CLOSED" : project.project_status;
    const labels: Record<string, string> = { CLOSED: "Recruitment closed", COMPLETED: "Completed", CANCELLED: "Cancelled" };
    return [{
      id: project.project_id,
      title: project.title ?? "Untitled project",
      position: membership?.position_name ?? "Not specified",
      owned: membership?.is_owner === true,
      type: project.type_name ?? "Project",
      members: positions.reduce((count, position) => count + (position.accepted_count ?? 0), 0),
      capacity: project.max_members,
      status: status === "OPEN" ? filled ? "All positions filled" : open ? "Recruiting" : "No open positions" : labels[status ?? ""] ?? "Status unavailable",
      recruiting: status === "OPEN" && open,
    }];
  })} />;
}
