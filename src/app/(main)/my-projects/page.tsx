import { Badge, statusTone } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const projectStatusLabels: Record<string, string> = {
  OPEN: "เปิดรับ",
  CLOSED: "ปิดรับ",
  COMPLETED: "เสร็จสิ้น",
  CANCELLED: "ยกเลิกแล้ว",
};

export default async function MyProjectsPage() {
  const userId = await requireUser();
  const supabase = await createClient();
  const memberships = await supabase.from("project_members")
    .select("project_id, position_name, is_owner")
    .eq("user_id", userId);
  const byProject = new Map(memberships.data?.flatMap((membership) =>
    membership.project_id ? [[membership.project_id, membership] as const] : [],
  ));
  const projects = byProject.size
    ? await supabase.from("projects").select("project_id, title, project_status")
      .in("project_id", [...byProject.keys()])
      .order("created_at", { ascending: false }).order("project_id")
    : null;

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">My Projects</h1>
        <p className="text-gray-text">โปรเจกต์ที่คุณดูแลและโปรเจกต์ที่คุณเป็นสมาชิก</p>
      </header>
      {memberships.error || projects?.error ? (
        <Card role="alert">โหลดโปรเจกต์ของคุณไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</Card>
      ) : [true, false].map((owned) => {
        const rows = projects?.data?.filter(({ project_id }) => byProject.get(project_id)?.is_owner === owned) ?? [];
        return (
          <section key={String(owned)} className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">{owned ? "โปรเจกต์ที่คุณเป็นเจ้าของ" : "โปรเจกต์ที่คุณเป็นสมาชิก"}</h2>
            {rows.length === 0 ? (
              <EmptyState title={owned ? "ยังไม่มีโปรเจกต์ที่คุณเป็นเจ้าของ" : "ยังไม่มีโปรเจกต์ที่ตอบรับคุณเข้าทีม"} />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {rows.map(({ project_id, title, project_status }) => (
                  <li key={project_id} className="min-w-0">
                    <Card className="flex h-full flex-col items-start gap-3">
                      <div className="flex w-full flex-wrap items-start justify-between gap-2">
                        <h3 className="min-w-0 wrap-break-word text-lg font-semibold">{title}</h3>
                        <Badge tone={statusTone(project_status)}>{projectStatusLabels[project_status] ?? "ไม่ทราบสถานะ"}</Badge>
                      </div>
                      <p className="text-sm text-gray-text">ตำแหน่ง: {byProject.get(project_id)?.position_name ?? "ไม่ระบุ"}</p>
                      <div className="mt-auto flex flex-wrap gap-2">
                        <ButtonLink variant="outline" href={`/projects/${project_id}`}>ดูโปรเจกต์</ButtonLink>
                        {owned && <ButtonLink variant="ghost" href={`/projects/${project_id}/manage`}>จัดการใบสมัคร</ButtonLink>}
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </section>
  );
}
