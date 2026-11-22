import { TypeTag } from "@/components/projects/project-card";
import { ProjectStatusBadge } from "@/components/projects/status-badge";
import { ButtonLink } from "@/components/ui/button";
import { EyeIcon, PencilIcon } from "@/components/ui/icons";
import { applicationDateFormat } from "@/lib/application-display";
import { eventNoun, type ProjectStatusKind } from "@/lib/project-display";
import { projectHref } from "@/lib/project-origin";

export type SummaryProject = {
  id: string; title: string; description: string | null; typeName: string | null;
  statusLabel: string; kind: ProjectStatusKind; ownerName: string; members: number; maxMembers: number;
  eventDate: string | null; deadline: string | null; deadlinePassed: boolean; eventPassed: boolean;
};

const day = (value: string) => applicationDateFormat.format(new Date(`${value}T00:00:00+07:00`));

export function ManageSummary({ project }: { project: SummaryProject }) {
  return (
    <div className="rounded-xl border border-border bg-pure-white">
      <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap gap-2">
            <TypeTag quiet name={project.typeName ?? "Project"} />
            <ProjectStatusBadge kind={project.kind} label={project.statusLabel} />
          </div>
          <h1 className="wrap-break-word text-xl font-bold tracking-tight sm:text-2xl">{project.title}</h1>
          <p className="mt-1 line-clamp-2 wrap-break-word text-sm leading-6 text-gray-text">{project.description || "No description yet."}</p>
        </div>
        <div className="flex gap-2 [&>a]:flex-1 lg:[&>a]:flex-none">
          <ButtonLink variant="outline" href={projectHref(project.id, "manage")}><EyeIcon className="size-4" />View project</ButtonLink>
          {project.kind !== "completed" && project.kind !== "cancelled" && <ButtonLink variant="outline" href={`/projects/${project.id}/edit?from=manage`}><PencilIcon className="size-4" />Edit project</ButtonLink>}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-border px-4 py-3 text-sm sm:flex sm:flex-wrap sm:px-5 sm:gap-x-8">
        <div><dt className="text-gray-text">Owner</dt><dd className="wrap-break-word font-medium">{project.ownerName || "Unavailable"}</dd></div>
        <div><dt className="text-gray-text">Team</dt><dd className="font-medium">{project.members} / {project.maxMembers}</dd></div>
        {project.eventDate && <div><dt className="text-gray-text">{eventNoun(project.typeName)} date</dt><dd className={project.eventPassed ? "font-medium text-danger" : "font-medium"}>{day(project.eventDate)}</dd></div>}
        <div><dt className="text-gray-text">Application valid until</dt><dd className={project.deadlinePassed ? "font-medium text-danger" : "font-medium"}>{project.deadline ? day(project.deadline) : "No deadline"}</dd></div>
      </dl>
    </div>
  );
}
