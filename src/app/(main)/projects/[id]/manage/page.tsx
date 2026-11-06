import { notFound } from "next/navigation";
import { Badge, statusTone } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state";
import { applicationDateFormat, applicationStatusLabels } from "@/lib/application-display";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadApplicationProject } from "../application-project";
import { DecisionForm } from "./decision-form";

export default async function ManageProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUser();
  const { id } = await params;
  const data = await loadApplicationProject(id);
  if (!data) return <Card role="alert">โหลดโปรเจกต์ไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</Card>;
  const { project, positions } = data;
  if (project.created_by !== userId) notFound();

  const supabase = await createClient();
  const { data: applications, error } = await supabase.from("applications")
    .select(`
      application_id, project_position_id, application_status, message, applied_at, accepted_at, rejection_feedback,
      users(first_name, last_name, bio, contact_info, departments(department_name),
        user_skills(skill_level, skills(skill_name)))
    `)
    .eq("project_id", id).neq("user_id", userId)
    .order("applied_at", { ascending: false }).order("application_id", { ascending: false });
  const canDecide = project.project_status !== "COMPLETED" && project.project_status !== "CANCELLED";

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col items-start gap-2">
        <ButtonLink variant="ghost" href={`/projects/${id}`}>กลับไปที่โปรเจกต์</ButtonLink>
        <h1 className="text-3xl font-bold">Applicant Board</h1>
        <p className="wrap-break-word text-gray-text">{project.title}</p>
      </header>
      {error ? <Card role="alert">โหลดรายชื่อผู้สมัครไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</Card>
        : !applications?.length ? <EmptyState title="ยังไม่มีผู้สมัคร" />
          : positions.map((position) => {
            const rows = applications.filter((row) => row.project_position_id === position.project_position_id);
            if (!rows.length) return null;
            return (
              <section key={position.project_position_id} className="flex flex-col gap-3">
                <header className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-semibold">{position.position_name}</h2>
                  <span className="text-sm text-gray-text">เหลือ {position.remaining_count ?? 0} ที่</span>
                </header>
                <ul className="grid gap-3">
                  {rows.map((row) => {
                    const applicant = row.users;
                    return (
                      <li key={row.application_id} className="min-w-0">
                        <Card className="flex flex-col gap-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="wrap-break-word text-lg font-semibold">
                                {applicant ? `${applicant.first_name} ${applicant.last_name}` : "ไม่พบโปรไฟล์ผู้สมัคร"}
                              </h3>
                              {applicant?.departments?.department_name && <p className="text-sm text-gray-text">{applicant.departments.department_name}</p>}
                            </div>
                            <span aria-live="polite">
                              <Badge tone={statusTone(row.application_status)}>{applicationStatusLabels[row.application_status] ?? "ไม่ทราบสถานะ"}</Badge>
                            </span>
                          </div>
                          <p className="text-sm text-gray-text">
                            สมัครเมื่อ <time dateTime={row.applied_at}>{applicationDateFormat.format(new Date(row.applied_at))}</time>
                            {row.accepted_at && <> · ตอบรับเมื่อ <time dateTime={row.accepted_at}>{applicationDateFormat.format(new Date(row.accepted_at))}</time></>}
                          </p>
                          {row.message && <p className="wrap-break-word whitespace-pre-wrap text-sm">{row.message}</p>}
                          {applicant && (applicant.bio || applicant.contact_info || applicant.user_skills.length > 0) && (
                            <details className="rounded-lg bg-gray-bg px-4 text-sm">
                              <summary className="flex min-h-11 cursor-pointer items-center font-semibold">ข้อมูลผู้สมัคร</summary>
                              <dl className="grid gap-3 pb-4">
                                {applicant.bio && <div><dt className="font-semibold">เกี่ยวกับผู้สมัคร</dt><dd className="wrap-break-word whitespace-pre-wrap">{applicant.bio}</dd></div>}
                                {applicant.contact_info && <div><dt className="font-semibold">ช่องทางติดต่อ</dt><dd className="wrap-break-word whitespace-pre-wrap">{applicant.contact_info}</dd></div>}
                                {applicant.user_skills.length > 0 && (
                                  <div><dt className="font-semibold">ทักษะ</dt><dd><ul className="flex flex-wrap gap-2 pt-1">
                                    {applicant.user_skills.map(({ skills, skill_level }) => skills && (
                                      <li key={skills.skill_name}><Badge>{skills.skill_name} · {skill_level}</Badge></li>
                                    ))}
                                  </ul></dd></div>
                                )}
                              </dl>
                            </details>
                          )}
                          {row.rejection_feedback && <p className="wrap-break-word whitespace-pre-wrap text-sm"><strong>เหตุผลที่ไม่รับ:</strong> {row.rejection_feedback}</p>}
                          {row.application_status === "PENDING" && canDecide && (
                            <DecisionForm projectId={id} applicationId={row.application_id} hasSeat={(position.remaining_count ?? 0) > 0} />
                          )}
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
    </section>
  );
}
