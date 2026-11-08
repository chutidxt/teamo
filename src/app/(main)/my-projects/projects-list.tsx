"use client";

import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state";

type Project = {
  id: string; title: string; position: string; owned: boolean; type: string;
  members: number; capacity: number | null; status: string; recruiting: boolean;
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
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="my-projects-heading" className="text-3xl font-bold tracking-tight md:text-4xl">My Projects</h1>
          <p className="mt-3 text-gray-text">Your work, your teams, all in one place.</p>
        </div>
        <p className="text-sm text-gray-text">{projects.length} {projects.length === 1 ? "project" : "projects"}</p>
      </header>
      <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-x-6 border-b border-border">
        {filters.map(({ value, label }) => (
          <button key={value} ref={value === "all" ? allButton : undefined} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
            className={`flex min-h-12 items-center gap-2 border-b-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-navy ${filter === value ? "border-primary text-navy" : "border-transparent text-gray-text"}`}>
            {label}<span className="text-xs text-gray-text">{value === "all" ? projects.length : projects.filter((project) => project.owned === (value === "owned")).length}</span>
          </button>
        ))}
      </div>
      <p role="status" aria-atomic="true" className="text-sm text-gray-text">Showing {visible.length} {visible.length === 1 ? "project" : "projects"} · {filters.find(({ value }) => value === filter)?.label}</p>
      {visible.length === 0 ? (
        <EmptyState title={projects.length === 0 ? "No projects yet" : filter === "owned" ? "No projects owned by you" : "No joined projects yet"}
          description={projects.length === 0 ? "Projects you own or join after acceptance will appear here." : filter === "owned" ? "You are a member of a team, but don't own a project yet." : "Projects will appear here after an owner accepts your application."}
          action={projects.length ? <Button variant="outline" onClick={() => { setFilter("all"); allButton.current?.focus(); }}>Show all projects</Button> : undefined} />
      ) : (
        <ul className="divide-y divide-border border-b border-border">
          {visible.map((project) => {
            const initials = project.title.replace(/^\[DEMO\]\s*/i, "").split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
            return (
              <li key={project.id} className="flex min-w-0 flex-wrap items-center gap-4 py-6 md:gap-5 md:py-7">
                <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-soft-peach text-sm font-bold md:size-14">{initials}</span>
                <div className="min-w-0 flex-1 basis-52">
                  <h2 className="wrap-break-word text-lg font-semibold">{project.title}</h2>
                  <p className="mt-1 wrap-break-word text-sm text-gray-text">Position: {project.position}</p>
                  <p className="mt-2 wrap-break-word text-xs leading-5 text-gray-text">{project.owned ? "Owner" : "Member"} · {project.type} · {project.capacity !== null ? `${project.members}/${project.capacity} members` : `${project.members} ${project.members === 1 ? "member" : "members"}`}</p>
                </div>
                <Badge tone={project.recruiting ? "success" : "neutral"}>{project.status}</Badge>
                <div className="flex flex-wrap gap-2 lg:w-80 lg:shrink-0">
                  <ButtonLink variant="outline" href={`/projects/${project.id}`}>View Details<span className="sr-only"> for {project.title}</span></ButtonLink>
                  {project.owned && <ButtonLink variant="ghost" href={`/projects/${project.id}/manage`}>Manage applications<span className="sr-only"> for {project.title}</span></ButtonLink>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
