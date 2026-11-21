"use client";

import { useRef, useState } from "react";
import { ProjectCover } from "@/components/projects/project-cover";
import { ProjectStatusBadge } from "@/components/projects/status-badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { EyeIcon, FolderSearchIcon, PlusIcon } from "@/components/ui/icons";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { EmptyState } from "@/components/ui/state";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { PageHeader } from "@/components/ui/page-header";
import type { ProjectStatusKind } from "@/lib/project-display";
import { projectHref } from "@/lib/project-origin";

type Project = {
  id: string; title: string; imageUrl: string | null; position: string; owned: boolean; type: string;
  members: number; capacity: number | null; status: string; recruiting: boolean; kind: ProjectStatusKind;
};
const filters = [
  { value: "all", label: "All projects" },
  { value: "owned", label: "Owned by you" },
  { value: "joined", label: "Joined" },
];

export function ProjectsList({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState("all");
  const allButton = useRef<HTMLButtonElement>(null);
  const visible = projects.filter((project) => filter === "all" || project.owned === (filter === "owned"));

  return (
    <section aria-labelledby="my-projects-heading" className="flex flex-col gap-6">
      <PageHeader headingId="my-projects-heading" title="My Projects" description="Your work, your teams, all in one place.">
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:items-end">
          <ButtonLink href="/projects/new?from=my-projects"><PlusIcon className="size-5" />Create project</ButtonLink>
          <p className="text-sm text-gray-text">{projects.length} {projects.length === 1 ? "project" : "projects"}</p>
        </div>
      </PageHeader>
      <FilterTabs label="Filter projects" value={filter} onChange={setFilter}
        options={filters.map(({ value, label }) => ({ value, label, count: value === "all" ? projects.length : projects.filter((project) => project.owned === (value === "owned")).length,
          ref: value === "all" ? allButton : undefined }))} />
      <p role="status" aria-atomic="true" className="text-sm text-gray-text">Showing {visible.length} {visible.length === 1 ? "project" : "projects"} · {filters.find(({ value }) => value === filter)?.label}</p>
      {visible.length === 0 ? (
        <EmptyState icon={<FolderSearchIcon />} title={projects.length === 0 ? "No projects yet" : filter === "owned" ? "No projects owned by you" : "No joined projects yet"}
          description={projects.length === 0 ? "Projects you own or join after acceptance will appear here." : filter === "owned" ? "You are a member of a team, but don't own a project yet." : "Projects will appear here after an owner accepts your application."}
          action={projects.length ? <Button variant="outline" onClick={() => { setFilter("all"); allButton.current?.focus(); }}>Show all projects</Button> : <ButtonLink href="/explore" variant="outline">Explore projects</ButtonLink>} />
      ) : (
        <ul className="divide-y divide-border border-b border-border">
          {visible.map((project) => {
            return (
              <li key={project.id} className="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] items-start gap-x-3 gap-y-5 py-6 sm:flex sm:flex-wrap sm:items-center md:gap-x-5 md:py-7">
                {project.imageUrl
                  ? <ProjectCover imageUrl={project.imageUrl} title={project.title} projectId={project.id} className="aspect-square size-12 rounded-xl md:size-14" />
                  : <InitialsAvatar name={project.title.replace(/^\[DEMO\]\s*/i, "")} className="size-12 rounded-xl bg-soft-peach text-sm font-bold md:size-14" />}
                <div className="min-w-0 flex-1 sm:basis-52">
                  <h2 className="wrap-break-word text-lg font-semibold leading-7">{project.title}</h2>
                  <p className="mt-1 wrap-break-word text-sm leading-6 text-gray-text">Position: {project.position}</p>
                  <p className="mt-2 wrap-break-word text-xs leading-5 text-gray-text">{project.owned ? "Owner" : "Member"} · {project.type} · {project.capacity !== null ? `${project.members}/${project.capacity} members` : `${project.members} ${project.members === 1 ? "member" : "members"}`}</p>
                  <div className="mt-3"><ProjectStatusBadge kind={project.kind} label={project.status} /></div>
                </div>
                <div className="col-span-2 grid w-full gap-2 sm:ml-auto sm:flex sm:w-auto sm:flex-wrap sm:justify-end lg:w-88 lg:shrink-0">
                  <ButtonLink variant="outline" className="min-h-12" href={projectHref(project.id, "my-projects")}><EyeIcon className="size-4" />View project<span className="sr-only"> for {project.title}</span></ButtonLink>
                  {project.owned && <ButtonLink variant="secondary" className="min-h-12" href={`/projects/${project.id}/manage`}>Manage project<span className="sr-only"> for {project.title}</span></ButtonLink>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
