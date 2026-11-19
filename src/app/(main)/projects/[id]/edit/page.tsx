import { notFound } from "next/navigation";
import { ProjectForm, type ProjectInitial } from "@/components/projects/project-form";
import { ButtonLink } from "@/components/ui/button";
import { requireProfile } from "@/lib/auth";
import { bangkokToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";
import { editBack, parseOrigin } from "@/lib/project-origin";
import { editProjectFrom } from "./actions";

export default async function EditProjectPage({ params, searchParams }: PageProps<"/projects/[id]/edit">) {
  const { user_id: userId } = await requireProfile();
  const { id } = await params;
  const { from } = await searchParams;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: project } = await supabase.from("projects").select("*").eq("project_id", id).maybeSingle();
  if (!project || project.created_by !== userId) notFound();
  if (project.project_status === "COMPLETED" || project.project_status === "CANCELLED") {
    const origin = parseOrigin(typeof from === "string" ? from : null);
    const back = editBack(id, origin);
    const completed = project.project_status === "COMPLETED";
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-4">
        <div>
          <ButtonLink variant="ghost" className="-ml-4" href={back.href}>{back.label}</ButtonLink>
        </div>
        <h1 className="text-4xl font-bold">Edit project</h1>
        <p role="status" className="rounded-xl border border-border px-4 py-3 text-sm text-gray-text">
          This project is {completed ? "completed" : "cancelled"}, so it can no longer be edited.
        </p>
      </div>
    );
  }

  const [types, positions, skills, availability, applications, positionSkills] = await Promise.all([
    supabase.from("project_types").select("project_type_id, type_name").order("type_name"),
    supabase.from("positions").select("position_id, position_name, category").order("category").order("position_name"),
    supabase.from("skills").select("skill_id, skill_name, category").order("category").order("skill_name"),
    supabase.from("position_availability").select("project_position_id, position_id, required_count, accepted_count").eq("project_id", id),
    supabase.from("applications").select("project_position_id, user_id, application_status").eq("project_id", id),
    supabase.from("project_position_skills").select("project_position_id, skill_id, project_positions!inner(project_id)").eq("project_positions.project_id", id),
  ]);
  if (types.error || positions.error || skills.error || availability.error || applications.error || positionSkills.error) {
    return <p role="alert" className="text-sm text-gray-text">Could not load this project. Refresh this page to try again.</p>;
  }

  const applied = new Set((applications.data ?? []).map((a) => a.project_position_id));
  const ownerPositionId =
    (availability.data ?? []).find((row) =>
      (applications.data ?? []).some((a) => a.user_id === userId && a.application_status === "ACCEPTED" && a.project_position_id === row.project_position_id),
    )?.position_id ?? "";

  const initial: ProjectInitial = {
    title: project.title,
    description: project.description ?? "",
    imageUrl: project.image_url,
    typeId: project.project_type_id,
    maxMembers: String(project.max_members),
    deadline: project.deadline ?? "",
    ownerPositionId,
    eventDate: project.event_date ?? "",
    event: {
      url: project.event_url ?? "",
      name: project.event_name ?? "",
      organizer: project.organizer ?? "",
      prize: project.prize ?? "",
      location: project.event_location ?? "",
    },
    status: project.project_status,
    roles: (availability.data ?? []).map((row) => ({
      positionId: row.position_id ?? "",
      count: row.required_count ?? 1,
      skillIds: (positionSkills.data ?? []).filter((s) => s.project_position_id === row.project_position_id).map((s) => s.skill_id),
      minCount: row.accepted_count ?? 0,
      locked: applied.has(row.project_position_id ?? ""),
    })),
  };
  const origin = parseOrigin(typeof from === "string" ? from : null);
  const back = editBack(id, origin);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <ProjectForm
        mode="edit"
        heading={
          <div className="flex flex-col gap-1">
            <div>
              <ButtonLink variant="ghost" className="-ml-4" href={back.href}>
                {back.label}
              </ButtonLink>
            </div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Edit</p>
            <h1 className="text-4xl font-bold">Edit project</h1>
            <p className="mt-2 text-gray-text">Update your project details and the people you need.</p>
          </div>
        }
        action={editProjectFrom.bind(null, id, origin)}
        initial={initial}
        today={bangkokToday()}
        backHref={back.href}
        types={(types.data ?? []).map((t) => ({ id: t.project_type_id, name: t.type_name }))}
        positions={(positions.data ?? []).map((p) => ({ id: p.position_id, name: p.position_name, group: p.category }))}
        skills={(skills.data ?? []).map((s) => ({ id: s.skill_id, name: s.skill_name, group: s.category }))}
      />
    </div>
  );
}
