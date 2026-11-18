import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { isOpenPosition } from "@/lib/project-display";
import { createClient } from "@/lib/supabase/server";
import { detailHref, parseOrigin } from "@/lib/project-origin";
import { loadApplicationProject } from "../application-project";
import { ApplyForm } from "./apply-form";

export default async function ApplyPage({ params, searchParams }: PageProps<"/projects/[id]/apply">) {
  const userId = await requireUser();
  const { id } = await params;
  const { from } = await searchParams;
  const backHref = detailHref(id, parseOrigin(from));
  const data = await loadApplicationProject(id);
  if (!data) return <Card role="alert">Could not load positions. Refresh this page to try again.</Card>;

  const { project, positions } = data;
  const options = positions.flatMap((position) =>
    isOpenPosition(position) && position.project_position_id && position.position_name
      ? [{ id: position.project_position_id, name: position.position_name }]
      : [],
  );
  const unavailable = project.created_by === userId
    ? "You own this project and are already on the team."
    : project.project_status !== "OPEN" || project.is_past_deadline || options.length === 0
      ? "This project has no positions accepting applications."
      : null;

  const supabase = await createClient();
  const [recommendedSkills, userSkills] = unavailable ? [null, null] : await Promise.all([
    supabase.from("project_positions")
      .select("project_position_id, project_position_skills(skill_id, skills(skill_name))")
      .eq("project_id", id),
    supabase.from("user_skills").select("skill_id").eq("user_id", userId),
  ]);
  const skillsByPosition = new Map(recommendedSkills?.data?.map((position) => [
    position.project_position_id,
    position.project_position_skills.map(({ skill_id, skills }) => ({ id: skill_id, name: skills.skill_name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  ]));
  const formPositions = options.map((position) => ({
    ...position,
    skills: recommendedSkills?.error ? null : skillsByPosition.get(position.id) ?? [],
  }));

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Apply for a position</h1>
        <p className="wrap-break-word text-gray-text">{project.title}</p>
      </header>
      <Card>
        {unavailable ? (
          <div className="flex flex-col items-start gap-3">
            <p>{unavailable}</p>
            <ButtonLink variant="ghost" href={backHref}>Back to Project</ButtonLink>
          </div>
        ) : <ApplyForm projectId={id} positions={formPositions} backHref={backHref} userSkillIds={userSkills?.error ? null : userSkills?.data?.map(({ skill_id }) => skill_id) ?? []} />}
      </Card>
    </section>
  );
}
