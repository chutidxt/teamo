import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadApplicationProject } from "../application-project";
import { ApplicantBoard } from "./applicant-board";

export default async function ManageProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUser();
  const { id } = await params;
  const data = await loadApplicationProject(id);
  if (!data) return <Card role="alert">Could not load this project. Refresh this page to try again.</Card>;
  const { project, positions } = data;
  if (project.created_by !== userId) notFound();

  const supabase = await createClient();
  const { data: applications, error } = await supabase.from("applications")
    .select(`
      application_id, project_position_id, application_status, message, applied_at, accepted_at, rejection_feedback,
      users(first_name, last_name, bio, contact_info, departments(department_name),
        user_skills(skill_level, skills(skill_name)))
    `)
    .eq("project_id", id).neq("user_id", userId)
    .order("applied_at", { ascending: false }).order("application_id", { ascending: false });

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col items-start gap-3">
        <ButtonLink variant="ghost" className="-ml-4" href={`/projects/${id}`}>← Back to Project</ButtonLink>
        <p className="wrap-break-word text-sm font-medium text-gray-text">{project.title}</p>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Applicant Board</h1>
        <p className="max-w-2xl text-gray-text">Meet your potential teammates. Review their introductions and find the right people for your project.</p>
      </header>
      {error ? <Card role="alert">Could not load applicants. Refresh this page to try again.</Card> : (
        <ApplicantBoard projectId={id} positions={positions}
          canDecide={project.project_status !== "COMPLETED" && project.project_status !== "CANCELLED"}
          applications={(applications ?? []).map((row) => ({
            id: row.application_id,
            positionId: row.project_position_id,
            status: row.application_status,
            appliedAt: row.applied_at,
            acceptedAt: row.accepted_at,
            message: row.message,
            feedback: row.rejection_feedback,
            name: row.users ? `${row.users.first_name} ${row.users.last_name}` : "Applicant profile unavailable",
            department: row.users?.departments?.department_name ?? null,
            bio: row.users?.bio ?? null,
            contact: row.users?.contact_info ?? null,
            skills: row.users?.user_skills.flatMap(({ skills, skill_level }) => skills ? [{ name: skills.skill_name, level: skill_level }] : []) ?? [],
          }))} />
      )}
    </section>
  );
}
