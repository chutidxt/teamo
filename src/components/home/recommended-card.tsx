import Link from "next/link";
import { ProjectCover } from "@/components/projects/project-cover";
import { TypeTag } from "@/components/projects/project-card";
import { ClockIcon, UsersIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export type RecommendedCardData = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  ownerName: string;
  typeName: string;
  closes: string | null;
  closesSoon: boolean;
  acceptedCount: number;
  maxMembers: number;
  openPositions: string[];
  matchedSkills: string[];
};

const MAX_TAGS = 3;
const pill = "inline-flex items-center rounded-full border border-border px-3 py-1 text-xs font-medium text-navy";

export function RecommendedCard({ project }: { project: RecommendedCardData }) {
  const shown = project.openPositions.slice(0, MAX_TAGS);
  const extra = project.openPositions.length - shown.length;
  const matched = project.matchedSkills.length;

  return (
    <article className="flex h-full w-full flex-col gap-3 rounded-2xl border border-border bg-pure-white p-4 transition-colors focus-within:border-primary hover:border-primary">
      <div className="flex items-center justify-between gap-2">
        {project.closes ? (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold",
              project.closesSoon ? "text-primary" : "text-gray-text",
            )}
          >
            <ClockIcon className="size-4" />
            {project.closes}
          </span>
        ) : (
          <span className="text-[0.8125rem] font-semibold text-success">Open</span>
        )}
        {project.typeName && <TypeTag name={project.typeName} />}
      </div>

      <ProjectCover
        imageUrl={project.imageUrl}
        ownerName={project.ownerName}
        projectId={project.id}
        className="min-[520px]:aspect-[2/1]"
      />

      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold leading-snug">{project.title}</h3>
        <p className="line-clamp-2 min-h-10 text-sm text-gray-text">{project.description}</p>
      </div>

      <p className="flex items-center gap-1.5 text-sm text-gray-text">
        <UsersIcon className="size-5 text-navy" />
        {project.acceptedCount}/{project.maxMembers} members
      </p>

      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-semibold text-navy">Open positions</p>
        <ul className="flex flex-wrap gap-1.5" aria-label="Open positions">
          {shown.map((name) => (
            <li key={name}>
              <span className={pill}>{name}</span>
            </li>
          ))}
          {extra > 0 && (
            <li>
              <span className={pill}>+{extra}</span>
            </li>
          )}
        </ul>
      </div>

      {matched > 0 && (
        <p className="rounded-lg bg-soft-peach px-3 py-2 text-xs text-navy">
          <span className="font-semibold">
            Matches {matched} of your skills:
          </span>{" "}
          {project.matchedSkills.join(", ")}
        </p>
      )}

      <Link
        href={`/projects/${project.id}`}
        aria-label={`View project: ${project.title}`}
        className="mt-auto inline-flex min-h-11 items-center justify-center rounded-lg border border-navy bg-pure-white px-4 text-sm font-semibold text-navy transition-colors hover:border-primary hover:bg-soft-peach hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        View project
      </Link>
    </article>
  );
}
