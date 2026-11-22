import { Suspense, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ExternalLinkIcon, PencilIcon, UsersIcon } from "@/components/ui/icons";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { cn } from "@/lib/cn";
import { applicationDateFormat } from "@/lib/application-display";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { trustedImageUrl } from "@/lib/storage/r2";
import { ProjectStatusBadge } from "@/components/projects/status-badge";
import { eventNoun, getProjectRecruitment, hasEventDetails, isOpenPosition } from "@/lib/project-display";
import { backTarget, parseOrigin } from "@/lib/project-origin";
import { loadApplicationProject } from "./application-project";
import { ProjectCover } from "@/components/projects/project-cover";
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
    project.created_by ? supabase.from("public_profiles").select("first_name, last_name").eq("user_id", project.created_by).maybeSingle() : Promise.resolve(null),
  ]);
  const ownerName = [owner?.data?.first_name, owner?.data?.last_name].filter(Boolean).join(" ");
  const skillsByPosition = new Map(preferredSkills.data?.map((position) => [
    position.project_position_id,
    position.project_position_skills.map(({ skills }) => skills.skill_name).sort(),
  ]));
  const active = myApplications?.data?.find(({ application_status }) => application_status === "PENDING" || application_status === "ACCEPTED");
  const rejectedPositions = new Set(myApplications?.data?.filter(({ application_status }) => application_status === "REJECTED").map(({ project_position_id }) => project_position_id));
  const { isAccepting, openPositions, allFilled, label: statusLabel, kind } = getProjectRecruitment(project, positions);
  const openSeats = isAccepting ? openPositions.reduce((total, position) => total + (position.remaining_count ?? 0), 0) : 0;
  const dateFormat = (value: string) => applicationDateFormat.format(new Date(`${value}T00:00:00+07:00`));
  const canApply = isAccepting && !isOwner && !active && !myApplications?.error
    && openPositions.some((position) => position.project_position_id && !rejectedPositions.has(position.project_position_id));

  const showEvent = hasEventDetails(project);
  const noun = eventNoun(project.type_name);
  const facts: { label: string; value: ReactNode; wide?: boolean }[] = [
    ...(!showEvent && project.event_name ? [{ label: `${noun} name`, value: project.event_name, wide: true }] : []),
    { label: "Apply by", value: project.deadline ? <time dateTime={project.deadline}>{dateFormat(project.deadline)}</time> : "No deadline" },
    ...(project.event_date ? [{ label: `${noun} date`, value: <time dateTime={project.event_date}>{dateFormat(project.event_date)}</time> }] : []),
    { label: "Open seats", value: isAccepting ? String(openSeats) : "Closed" },
    { label: "Team size", value: project.max_members ? `${project.max_members} people` : "Not set" },
  ];
  const stacked = facts.some(({ wide }) => wide);
  const eventLink = project.event_url ? (
    <a href={project.event_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-pure-white px-4 text-sm font-semibold text-primary transition-colors hover:border-primary hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      {noun} page<ExternalLinkIcon className="size-4" /><span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : null;
  const eventDetails = [
    ...(project.event_location ? [{ label: "Location", value: project.event_location }] : []),
    ...(project.prize ? [{ label: "Prize", value: project.prize }] : []),
  ];
  const eventRow = "flex flex-wrap items-center gap-x-4 gap-y-2";
  const compactEvent = !project.event_description && !project.event_name && !project.organizer;

  return (
    <section className="flex flex-col gap-8">
      <div><ButtonLink variant="ghost" className="-ml-4" href={back.href}>{back.label}</ButtonLink></div>
      <ProjectCover
        imageUrl={trustedImageUrl(project.image_url)}
        title={project.title}
        projectId={id}
        className="max-h-64 sm:aspect-3/1"
      />
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-border pb-8">
        <div className="min-w-0 flex-1 basis-96">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Badge>{project.type_name ?? "Project"}</Badge>
            <ProjectStatusBadge kind={kind} label={statusLabel} />
          </div>
          <h1 className="wrap-break-word text-3xl font-bold tracking-tight md:text-4xl">{project.title}</h1>
          <p className="mt-3 wrap-break-word text-sm text-gray-text">
            {ownerName && <>by {ownerName}</>}
            {isOwner && <>{ownerName ? " · " : ""}You own this project.</>}
            {!isOwner && active?.application_status === "ACCEPTED" && <> · You&apos;re on this team.</>}
            {!isOwner && active?.application_status === "PENDING" && <> · Your application is awaiting a decision.</>}
          </p>
          <dl className={cn("text-sm", stacked ? "mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:flex-wrap sm:gap-x-10" : "mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 lg:flex lg:flex-wrap lg:gap-x-6")}>
            {facts.map(({ label, value, wide }) => (
              <div key={label} className={cn(stacked ? "flex min-w-0 flex-col gap-0.5" : "contents lg:flex lg:gap-1.5", wide && "col-span-2 sm:basis-full")}>
                <dt className={stacked ? "text-xs text-gray-text" : "text-gray-text"}>{label}</dt>
                <dd className="wrap-break-word font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
          {isOwner ? <>
            <div className="flex gap-2 [&>a]:flex-1 sm:[&>a]:flex-none">
              {kind !== "completed" && kind !== "cancelled" && <ButtonLink variant={back.origin === "manage" ? "secondary" : "outline"} href={`/projects/${id}/edit?from=${back.origin}`}><PencilIcon className="size-4" />Edit project</ButtonLink>}
              {back.origin !== "manage" && <ButtonLink variant="secondary" href={`/projects/${id}/manage`}>Manage project</ButtonLink>}
            </div>
            {back.origin !== "manage" && <p className="text-xs leading-5 text-gray-text sm:max-w-64 sm:text-right">Review applicants and build your team.</p>}
          </> : active?.application_status === "ACCEPTED" ? (
            back.origin !== "my-projects" && <ButtonLink variant="outline" href="/my-projects">View My Projects</ButtonLink>
          ) : active?.application_status === "PENDING" ? (
            back.origin !== "applications" && <ButtonLink variant="outline" href="/applications">View applications</ButtonLink>
          ) : canApply ? <>
            <ButtonLink href={`/projects/${id}/apply?from=${back.origin}`}>Apply for a position</ButtonLink>
            <p className="text-xs leading-5 text-gray-text sm:text-right">One active application per project.</p>
          </> : null}
        </div>
      </header>
      {myApplications?.error && <p role="alert" className="text-sm text-gray-text">Could not check your application status. Refresh this page before applying.</p>}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="project-about">
            <h2 id="project-about" className="text-xl font-semibold">About this project</h2>
            <p className="mt-3 max-w-[68ch] wrap-break-word whitespace-pre-wrap text-base leading-7">{project.description || "The owner hasn't added a description yet."}</p>
          </section>
          {showEvent && (
            <section aria-labelledby="project-event" className="border-t border-border pt-8">
              {compactEvent ? (
                <div className={cn(eventRow, "justify-between")}>
                  <h2 id="project-event" className="text-xl font-semibold">{noun} details</h2>
                  <div className={eventRow}>
                    {eventDetails.length > 0 && (
                      <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        {eventDetails.map(({ label, value }) => (
                          <div key={label} className="flex gap-1.5"><dt className="text-gray-text">{label}</dt><dd className="wrap-break-word font-medium">{value}</dd></div>
                        ))}
                      </dl>
                    )}
                    {eventLink}
                  </div>
                </div>
              ) : (
                <>
                  <h2 id="project-event" className="text-xl font-semibold">{noun} details</h2>
                  {project.event_name && <p className="mt-3 wrap-break-word font-semibold">{project.event_name}</p>}
                  {project.organizer && <p className="mt-0.5 wrap-break-word text-sm text-gray-text">Organized by {project.organizer}</p>}
                  {project.event_description && <p className="mt-2 max-w-[68ch] wrap-break-word whitespace-pre-wrap text-sm leading-6 text-slate">{project.event_description}</p>}
                  {eventDetails.length > 0 && (
                    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                      {eventDetails.map(({ label, value }) => (
                        <div key={label} className="contents"><dt className="text-gray-text">{label}</dt><dd className="min-w-0 wrap-break-word font-medium">{value}</dd></div>
                      ))}
                    </dl>
                  )}
                  {eventLink && <div className="mt-3">{eventLink}</div>}
                </>
              )}
            </section>
          )}
          <section aria-labelledby="project-positions" className="border-t border-border pt-8">
            <header className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="project-positions" className="text-xl font-semibold">Positions</h2>
              <span className="text-sm text-gray-text">{positions.length} {positions.length === 1 ? "role" : "roles"}</span>
            </header>
            <p className="mb-4 text-sm text-gray-text">Preferred skills are a guide, not a requirement to apply.</p>
            {preferredSkills.error && <p role="alert" className="mb-3 text-sm text-gray-text">Could not load preferred skills. Refresh this page to try again.</p>}
            {positions.length === 0 ? <EmptyState size="compact" icon={<UsersIcon />} title="No positions yet" description="Positions will appear here when the owner adds them." /> : (
              <ul className="divide-y divide-border rounded-xl border border-border bg-pure-white px-5 md:px-6">
                {positions.map((position) => {
                  const open = isAccepting && isOpenPosition(position);
                  const filled = (position.remaining_count ?? 0) === 0;
                  const skills = position.project_position_id ? skillsByPosition.get(position.project_position_id) : undefined;
                  const previouslyRejected = position.project_position_id && rejectedPositions.has(position.project_position_id);
                  return (
                    <li key={position.project_position_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 py-5">
                      <h3 className="wrap-break-word font-semibold">{position.position_name ?? "Unnamed position"}</h3>
                      <Badge tone={open ? "success" : "neutral"}>{open ? `${position.remaining_count} ${(position.remaining_count ?? 0) === 1 ? "seat" : "seats"} open` : filled ? "Filled" : "Closed"}</Badge>
                      <p className="col-span-2 text-sm text-gray-text">{position.accepted_count ?? 0} of {position.required_count ?? 0} filled</p>
                      {!preferredSkills.error && (skills?.length ? (
                        <ul className="col-span-2 mt-2 flex flex-wrap gap-2">{skills.map((skill) => <li key={skill}><Badge className="whitespace-normal wrap-break-word">{skill}</Badge></li>)}</ul>
                      ) : <p className="col-span-2 text-sm text-gray-text">No preferred skills listed.</p>)}
                      {previouslyRejected && <p className="col-span-2 mt-2 text-sm leading-6 text-gray-text">You were previously declined for this position. You can apply for a different open position.</p>}
                    </li>
                  );
                })}
              </ul>
            )}
            {isAccepting && !isOwner && !active && !myApplications?.error && openPositions.length > 0 && !canApply && (
              <p className="mt-4 text-sm leading-6 text-gray-text">You have already been declined for the available positions. You can apply when a different position opens.</p>
            )}
            {isAccepting && openPositions.length === 0 && allFilled && <p className="mt-4 text-sm leading-6 text-gray-text">All positions are filled. This project is not accepting new applications.</p>}
            {!isAccepting && <p className="mt-4 text-sm leading-6 text-gray-text">This project is not accepting new applications.</p>}
          </section>
        </div>
        <aside className="min-w-0 border-t border-border pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7" aria-label="Project team">
          <Suspense fallback={<LoadingState label="Loading team members…" />}>
            <ProjectMembers projectId={id} maxMembers={project.max_members} />
          </Suspense>
        </aside>
      </div>
    </section>
  );
}
