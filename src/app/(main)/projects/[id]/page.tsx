import { Suspense } from "react";
import { Badge, statusTone } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isOpenPosition, loadApplicationProject } from "./application-project";
import { ProjectMembers } from "./project-members";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUser();
  const { id } = await params;
  const data = await loadApplicationProject(id);
  if (!data) return <Card role="alert">โหลดโปรเจกต์ไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</Card>;

  const { project, positions } = data;
  const supabase = await createClient();
  const preferredSkills = await supabase.from("project_positions")
    .select("project_position_id, project_position_skills(skills(skill_name))")
    .eq("project_id", id);
  const skillsByPosition = new Map(preferredSkills.data?.map((position) => [
    position.project_position_id,
    position.project_position_skills.map(({ skills }) => skills.skill_name).sort(),
  ]));
  const isAccepting = project.project_status === "OPEN" && !project.is_past_deadline;
  const canApply = isAccepting && project.created_by !== userId && positions.some(isOpenPosition);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold wrap-break-word">{project.title}</h1>
        {project.description && <p className="wrap-break-word whitespace-pre-wrap text-gray-text">{project.description}</p>}
      </header>
      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">ตำแหน่งในโปรเจกต์</h2>
        {preferredSkills.error && <p role="alert" className="text-sm text-gray-text">โหลดทักษะที่แนะนำไม่สำเร็จ</p>}
        {positions.length === 0 ? <EmptyState title="ยังไม่มีตำแหน่ง" /> : (
          <ul className="grid gap-3">
            {positions.map((position) => {
              const open = isAccepting && isOpenPosition(position);
              const skills = position.project_position_id ? skillsByPosition.get(position.project_position_id) : undefined;
              return (
                <li key={position.project_position_id}>
                  <Card className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold">{position.position_name}</h3>
                      {Boolean(skills?.length) && (
                        <p className="mt-1 wrap-break-word text-sm text-gray-text">ทักษะที่แนะนำ (ไม่บังคับ): {skills?.join(", ")}</p>
                      )}
                    </div>
                    <Badge tone={statusTone(open ? "OPEN" : "CLOSED")}>
                      {open ? `ว่าง ${position.remaining_count} ที่` : "ไม่เปิดรับ"}
                    </Badge>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {canApply && <div><ButtonLink href={`/projects/${id}/apply`}>สมัครตำแหน่ง</ButtonLink></div>}
      {project.created_by === userId && <div><ButtonLink href={`/projects/${id}/manage`}>จัดการใบสมัคร</ButtonLink></div>}
      <Suspense fallback={<LoadingState label="กำลังโหลดสมาชิกทีม..." />}>
        <ProjectMembers projectId={id} />
      </Suspense>
    </section>
  );
}
