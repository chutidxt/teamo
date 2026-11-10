import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { isOpenPosition, loadApplicationProject } from "../application-project";
import { ApplyForm } from "./apply-form";

export default async function ApplyPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUser();
  const { id } = await params;
  const data = await loadApplicationProject(id);
  if (!data) return <Card role="alert">โหลดตำแหน่งไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</Card>;

  const { project, positions } = data;
  const options = positions.flatMap((position) =>
    isOpenPosition(position) && position.project_position_id && position.position_name
      ? [{ id: position.project_position_id, name: position.position_name }]
      : [],
  );
  const unavailable = project.created_by === userId
    ? "คุณเป็นเจ้าของโปรเจกต์นี้"
    : project.project_status !== "OPEN" || project.is_past_deadline || options.length === 0
      ? "โปรเจกต์นี้ไม่มีตำแหน่งที่เปิดรับสมัครแล้ว"
      : null;

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">สมัครตำแหน่ง</h1>
        <p className="wrap-break-word text-gray-text">{project.title}</p>
      </header>
      <Card>
        {unavailable ? (
          <div className="flex flex-col items-start gap-3">
            <p>{unavailable}</p>
            <ButtonLink variant="ghost" href={`/projects/${id}`}>กลับไปที่โปรเจกต์</ButtonLink>
          </div>
        ) : <ApplyForm projectId={id} positions={options} />}
      </Card>
    </section>
  );
}
