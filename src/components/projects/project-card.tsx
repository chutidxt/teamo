import Link from "next/link";
import { CodeIcon, DocumentIcon, FlameIcon, LightbulbIcon, TrophyIcon, UsersIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { ProjectCover } from "./project-cover";
import { projectHref } from "@/lib/project-origin";

export type ProjectCardData = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  typeName: string;
  status: string;
  isPastDeadline: boolean;
  allFilled: boolean;
  deadline: string | null;
  acceptedCount: number;
  maxMembers: number;
  applicantCount: number | null;
  positions: string[];
  skills: string[];
  openSeats: number;
};

const MAX_TAGS = 3;
const HOT_MIN_APPLICANTS = 5;
const HOT_RATIO = 2;

export function isHot(p: Pick<ProjectCardData, "status" | "isPastDeadline" | "allFilled" | "applicantCount" | "openSeats">) {
  const open = p.status === "OPEN" && !p.isPastDeadline && !p.allFilled;
  return open && p.applicantCount !== null && p.applicantCount >= HOT_MIN_APPLICANTS && p.applicantCount >= HOT_RATIO * p.openSeats;
}

const TYPE_ICONS: Record<string, typeof CodeIcon> = {
  hackathon: CodeIcon,
  competition: TrophyIcon,
  "personal project": LightbulbIcon,
};

const pill = "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold";

export function displayStatus(status: string, isPastDeadline: boolean, allFilled = false) {
  if (status === "OPEN" && (isPastDeadline || allFilled)) return { label: "Closed", value: "CLOSED" };
  const labels: Record<string, string> = {
    OPEN: "Open",
    CLOSED: "Closed",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
  };
  return { label: labels[status] ?? status, value: status };
}

export function ProjectCard({ project }: { project: ProjectCardData }) {
  const status = displayStatus(project.status, project.isPastDeadline, project.allFilled);
  const inactive = status.value !== "OPEN";
  const hot = isHot(project);

  return (
    <article
      className={cn(
        "flex h-full w-full flex-col gap-3 rounded-2xl border border-border bg-pure-white p-4 transition-colors focus-within:border-primary hover:border-primary",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold",
            inactive ? "text-gray-text" : "text-success",
          )}
        >
          <span aria-hidden className="size-2 rounded-full bg-current" />
          {status.label}
        </span>
        {project.typeName && <TypeTag name={project.typeName} />}
      </div>

      <ProjectCover
        imageUrl={project.imageUrl}
        title={project.title}
        projectId={project.id}
        className={cn("min-[520px]:aspect-[2/1] lg:aspect-video", inactive && "opacity-60")}
      />

      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold leading-snug">{project.title}</h3>
        <p className="line-clamp-2 min-h-10 text-sm text-gray-text">{project.description}</p>
      </div>

      <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-text">
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Members</dt>
          <UsersIcon className="size-5 text-navy" />
          <dd>
            {project.acceptedCount}/{project.maxMembers} members
          </dd>
        </div>
        {project.applicantCount !== null && (
          <>
            <div aria-hidden className="h-5 w-0.5 rounded-full bg-border" />
            {hot ? (
              <div title="Popular: many people applied" className="flex items-center gap-1.5 font-semibold text-navy">
                <dt className="sr-only">Applicants</dt>
                <FlameIcon className="size-5 text-primary" />
                <dd>
                  <span className="sr-only">Popular: </span>
                  {project.applicantCount} {project.applicantCount === 1 ? "applicant" : "applicants"}
                </dd>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <dt className="sr-only">Applicants</dt>
                <DocumentIcon className="size-5 text-navy" />
                <dd>
                  {project.applicantCount} {project.applicantCount === 1 ? "applicant" : "applicants"}
                </dd>
              </div>
            )}
          </>
        )}
      </dl>

      {!inactive && <TagGroup label="Looking for" items={project.positions} tone="bg-soft-peach text-navy" />}
      {project.skills.length > 0 && (
        <TagGroup label="Recommended Skills" items={project.skills} tone="bg-gray-bg text-slate" />
      )}

      <Link
        href={projectHref(project.id, "explore")}
        aria-label={`View project: ${project.title}`}
        className={cn(
          "mt-auto inline-flex min-h-11 items-center justify-center rounded-lg border bg-pure-white px-4 text-sm font-semibold transition-colors hover:border-primary hover:bg-soft-peach hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          inactive ? "border-border text-gray-text" : "border-navy text-navy",
        )}
      >
        View project
      </Link>
    </article>
  );
}

function TagGroup({ label, items, tone }: { label: string; items: string[]; tone: string }) {
  const shown = items.slice(0, MAX_TAGS);
  const extra = items.length - shown.length;
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-semibold text-navy">{label}</p>
      {shown.length === 0 ? (
        <p className="text-sm text-gray-text">—</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5" aria-label={label}>
          {shown.map((s) => (
            <li key={s}>
              <span className={cn(pill, tone)}>{s}</span>
            </li>
          ))}
          {extra > 0 && (
            <li>
              <span className={cn(pill, tone)}>+{extra}</span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

// The bold tag is for places where applicants compare projects (Explore). `quiet` is for owner-only pages,
// where the owner already knows the type and the project status should read first.
export function TypeTag({ name, quiet = false }: { name: string; quiet?: boolean }) {
  const Icon = TYPE_ICONS[name.trim().toLowerCase()];
  if (quiet) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-bg px-3 py-1 text-xs text-slate">
        {Icon && <Icon className="size-3.5" />}
        {name}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary bg-soft-peach px-3 py-1 text-[0.8125rem] font-bold text-navy">
      {Icon && <Icon className="size-4 text-primary" />}
      {name}
    </span>
  );
}
