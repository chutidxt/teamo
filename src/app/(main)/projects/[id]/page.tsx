import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { applicationDateFormat } from "@/lib/application-display";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProjectStatusBadge } from "@/components/projects/status-badge";
import { getProjectRecruitment, isOpenPosition } from "@/lib/project-display";
import { backTarget, parseOrigin } from "@/lib/project-origin";
import { loadApplicationProject } from "./application-project";
import { ProjectCover } from "@/components/projects/project-cover";
import { fullName } from "@/lib/format";
import { ProjectMembers } from "./project-members";

export default async function ProjectDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const userId = await requireUser();
  const { id } = await params;
  const { from } = await searchParams;
  const data = await loadApplicationProject(id);
  if (!data) return <Card role="alert">Could not load this project. Refresh this page to try again.</Card>;

  const { project, positions } = data;
  const isOwner = project.created_by === userId;
  const back = backTarget(id, parseOrigin(from), isOwner);
  const supabase = await createClient();
  const [preferredSkills, myApplications, owner] = await Promise.all([
    supabase.from("project_positions")
      .select("project_position_id, project_position_skills(skills(skill_name))")
      .eq("project_id", id),
    isOwner ? Promise.resolve(null) : supabase.from("applications")
      .select("project_position_id, application_status")
      .eq("project_id", id).eq("user_id", userId)
      .in("application_status", ["PENDING", "ACCEPTED", "REJECTED"]),
    project.created_by
      ? supabase.from("public_profiles").select("first_name, last_name").eq("user_id", project.created_by).maybeSingle()
      : Promise.resolve(null),
  ]);
  const skillsByPosition = new Map(preferredSkills.data?.map((position) => [
    position.project_position_id,
    position.project_position_skills.map(({ skills }) => skills.skill_name).sort(),
  ]));
  const active = myApplications?.data?.find(({ application_status }) => application_status === "PENDING" || application_status === "ACCEPTED");
  const rejectedPositions = new Set(myApplications?.data?.filter(({ application_status }) => application_status === "REJECTED").map(({ project_position_id }) => project_position_id));
  const { isAccepting, openPositions, allFilled, label: statusLabel, kind } = getProjectRecruitment(project, positions);
  const canApply = isAccepting && !isOwner && !active && !myApplications?.error
    && openPositions.some((position) => position.project_position_id && !rejectedPositions.has(position.project_position_id));

  return (
    <section className="flex flex-col gap-8">
      <div><ButtonLink variant="ghost" className="-ml-4" href={back.href}>{back.label}</ButtonLink></div>
      <ProjectCover
        imageUrl={project.image_url}
        ownerName={fullName(owner?.data)}
        projectId={id}
        className="max-h-80 sm:aspect-21/9"
      />
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-border pb-8">
        <div className="min-w-0 flex-1 basis-96">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Badge>{project.type_name ?? "Project"}</Badge>
            <ProjectStatusBadge kind={kind} label={statusLabel} />
          </div>
          <h1 className="wrap-break-word text-3xl font-bold tracking-tight md:text-4xl">{project.title}</h1>
          {isOwner && <p className="mt-3 text-sm text-gray-text">You own this project.</p>}
          {!isOwner && active?.application_status === "ACCEPTED" && <p className="mt-3 text-sm text-gray-text">You're on this team.</p>}
          {!isOwner && active?.application_status === "PENDING" && <p className="mt-3 text-sm text-gray-text">Your application is awaiting a decision.</p>}
          <p className="mt-4 text-sm text-gray-text">Application deadline: {project.deadline ? <time dateTime={project.deadline}>{applicationDateFormat.format(new Date(`${project.deadline}T00:00:00+07:00`))} · 11:59 PM (Bangkok time)</time> : "No deadline set"}</p>
        </div>
        <div className="flex w-full flex-col items-start gap-2 sm:w-auto sm:max-w-64">
          {isOwner ? <>
            {back.origin !== "manage" && <>
              <ButtonLink variant="secondary" href={`/projects/${id}/manage`}>Manage project <span aria-hidden="true">↗</span></ButtonLink>
              <p className="text-xs leading-5 text-gray-text">Review applicants and build your team.</p>
            </>}
            {kind !== "completed" && kind !== "cancelled" && <ButtonLink variant={back.origin === "manage" ? "secondary" : "outline"} href={`/projects/${id}/edit?from=${back.origin}`}>Edit project</ButtonLink>}
          </> : active?.application_status === "ACCEPTED" ? (
            back.origin !== "my-projects" && <ButtonLink variant="outline" href="/my-projects">View My Projects</ButtonLink>
          ) : active?.application_status === "PENDING" ? (
            back.origin !== "applications" && <ButtonLink variant="outline" href="/applications">View applications</ButtonLink>
          ) : canApply ? <>
            <ButtonLink variant="secondary" href={`/projects/${id}/apply?from=${back.origin}`}>Apply for a position <span aria-hidden="true">↗</span></ButtonLink>
            <p className="text-xs leading-5 text-gray-text">One active application per project.</p>
          </> : null}
        </div>
      </header>
      {myApplications?.error && <p role="alert" className="text-sm text-gray-text">Could not check your application status. Refresh this page before applying.</p>}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="project-about">
            <h2 id="project-about" className="text-xl font-semibold">About this project</h2>
            <p className="mt-3 wrap-break-word whitespace-pre-wrap text-sm leading-7 text-gray-text">{project.description || "The owner hasn't added a description yet."}</p>
          </section>
          <section aria-labelledby="project-positions">
            <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="project-positions" className="text-xl font-semibold">Positions</h2>
              <span className="text-sm text-gray-text">{positions.length} {positions.length === 1 ? "role" : "roles"}</span>
            </header>
            {preferredSkills.error && <p role="alert" className="mb-3 text-sm text-gray-text">Could not load preferred skills. Refresh this page to try again.</p>}
            {positions.length === 0 ? <EmptyState title="No positions yet" description="Positions will appear here when the owner adds them." /> : (
              <ul className="divide-y divide-border rounded-xl border border-border bg-pure-white px-5 md:px-6">
                {positions.map((position) => {
                  const open = isAccepting && isOpenPosition(position);
                  const filled = (position.remaining_count ?? 0) === 0;
                  const skills = position.project_position_id ? skillsByPosition.get(position.project_position_id) : undefined;
                  const previouslyRejected = position.project_position_id && rejectedPositions.has(position.project_position_id);
                  return (
                    <li key={position.project_position_id} className="flex flex-wrap items-start justify-between gap-4 py-6">
                      <div className="min-w-0 flex-1 basis-56">
                        <h3 className="wrap-break-word font-semibold">{position.position_name ?? "Unnamed position"}</h3>
                        <p className="mt-1 text-xs leading-5 text-gray-text">Preferred skills · Not required to apply</p>
                        {!preferredSkills.error && (skills?.length ? (
                          <ul className="mt-3 flex flex-wrap gap-2">{skills.map((skill) => <li key={skill}><Badge className="whitespace-normal wrap-break-word">{skill}</Badge></li>)}</ul>
                        ) : <p className="mt-3 text-sm text-gray-text">No preferred skills listed.</p>)}
                        {previouslyRejected && <p className="mt-3 text-sm leading-6 text-gray-text">You were previously declined for this position. You can apply for a different open position.</p>}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span className="text-sm text-gray-text">{position.accepted_count ?? 0} of {position.required_count ?? 0} filled</span>
                        <Badge tone={open ? "success" : "neutral"}>{open ? `${position.remaining_count} ${(position.remaining_count ?? 0) === 1 ? "seat" : "seats"} open` : filled ? "Filled" : "Closed"}</Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-4 text-sm leading-6 text-gray-text">{!isAccepting ? "This project is not accepting new applications." : openPositions.length === 0 ? allFilled ? "All positions are filled. This project is not accepting new applications." : "No positions are currently accepting applications." : !isOwner && !active && !myApplications?.error && !canApply ? "You have already been declined for the available positions. You can apply when a different position opens." : "Preferred skills are a guide, not a requirement to apply."}</p>
          </section>
        </div>
        <aside className="min-w-0 border-t border-border pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7" aria-label="Project team">
          <Suspense fallback={<LoadingState label="Loading team members..." />}>
            <ProjectMembers projectId={id} maxMembers={project.max_members} />
          </Suspense>
        </aside>
      </div>
    </section>
  );
}
