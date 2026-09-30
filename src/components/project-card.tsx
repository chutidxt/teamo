import Link from "next/link";
import { ArrowUpRight, CalendarDays, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Project } from "@/lib/data";
import { dateLabel, statusLabels } from "@/lib/labels";
export function ProjectCard({
  project,
  accepted,
}: {
  project: Project;
  accepted: Map<string, number>;
}) {
  const filled = project.project_positions.reduce(
    (n, p) => n + (accepted.get(p.project_position_id) ?? 0),
    0,
  );
  const skills = [
    ...new Set(
      project.project_positions.flatMap((p) =>
        p.project_position_skills.map((s) => s.skills?.skill_name ?? ""),
      ),
    ),
  ].filter(Boolean);
  return (
    <Card className="group hover:border-primary flex h-full flex-col transition-colors">
      <CardContent className="flex flex-1 flex-col p-6">
        <div className="mb-6 flex items-center justify-between gap-2">
          <Badge>
            {statusLabels[project.project_types?.type_name ?? "GENERAL"]}
          </Badge>
          <span className="text-muted-foreground text-xs">
            {statusLabels[project.project_status]}
          </span>
        </div>
        <h2 className="text-xl leading-8 font-bold">
          <Link
            href={`/projects/${project.project_id}`}
            className="focus-visible:ring-ring outline-none focus-visible:ring-2"
          >
            {project.title}
          </Link>
        </h2>
        <p className="text-muted-foreground mt-3 line-clamp-2 text-sm leading-7">
          {project.description}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {skills.slice(0, 4).map((s) => (
            <Badge key={s} variant="secondary">
              {s}
            </Badge>
          ))}
        </div>
        <div className="mt-auto space-y-4 pt-7">
          <div className="text-muted-foreground flex flex-wrap gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <Users className="size-4" />
              {filled + 1} / {project.max_members} คน
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-4" />
              {dateLabel(project.deadline)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t pt-4 text-sm">
            <span className="text-muted-foreground">
              {
                project.project_positions.filter(
                  (p) => p.position_status === "OPEN",
                ).length
              }{" "}
              ตำแหน่งเปิดรับ
            </span>
            <Link
              href={`/projects/${project.project_id}`}
              className="text-primary inline-flex min-h-11 items-center gap-2 font-semibold"
            >
              ดูโปรเจกต์ <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
