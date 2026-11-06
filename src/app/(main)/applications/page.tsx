import Link from "next/link";
import { Badge, statusTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state";
import { applicationDateFormat, applicationStatusLabels } from "@/lib/application-display";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CancelApplication } from "./cancel-application";

export default async function ApplicationsPage() {
  const userId = await requireUser();
  const supabase = await createClient();
  const { data: applications, error } = await supabase
    .from("applications")
    .select(`
      application_id, application_status, applied_at, accepted_at, rejection_feedback,
      project_positions!inner(positions(position_name), projects!inner(project_id, title))
    `)
    .eq("user_id", userId)
    .neq("project_positions.projects.created_by", userId)
    .order("applied_at", { ascending: false })
    .order("application_id", { ascending: false });

  return (
    <section aria-labelledby="applications-heading" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 id="applications-heading" className="text-3xl font-bold">My Applications</h1>
        <p className="text-gray-text">ติดตามสถานะและดูประวัติใบสมัครของคุณ</p>
      </header>

      {error ? (
        <Card role="alert">
          <h2 className="font-semibold">โหลดใบสมัครไม่สำเร็จ</h2>
          <p className="mt-1 text-sm text-gray-text">ลองรีเฟรชหน้าเพื่อโหลดรายการอีกครั้ง</p>
        </Card>
      ) : !applications?.length ? (
        <EmptyState
          title="ยังไม่มีใบสมัคร"
          description="เมื่อสมัครตำแหน่งในโปรเจกต์แล้ว คุณจะติดตามสถานะได้ที่นี่"
        />
      ) : (
        <ul className="grid gap-4">
          {applications.map((application) => {
            const { projects: project, positions: position } = application.project_positions;
            const status = application.application_status;

            return (
              <li key={application.application_id} className="min-w-0">
                <Card className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold break-words">
                        <Link
                          href={`/projects/${project.project_id}`}
                          className="inline-flex min-h-11 items-center rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                        >
                          {project.title}
                        </Link>
                      </h2>
                      <p className="text-sm text-gray-text">{position.position_name}</p>
                    </div>
                    <span aria-live="polite">
                      <Badge tone={statusTone(status)}>{applicationStatusLabels[status] ?? "ไม่ทราบสถานะ"}</Badge>
                    </span>
                  </div>
                  <p className="text-sm text-gray-text">
                    สมัครเมื่อ <time dateTime={application.applied_at}>{applicationDateFormat.format(new Date(application.applied_at))}</time>
                    {status === "ACCEPTED" && application.accepted_at && (
                      <> · ตอบรับเมื่อ <time dateTime={application.accepted_at}>{applicationDateFormat.format(new Date(application.accepted_at))}</time></>
                    )}
                  </p>
                  {status === "REJECTED" && application.rejection_feedback && (
                    <div className="rounded-lg bg-gray-bg p-4 text-sm">
                      <h3 className="font-semibold">ข้อเสนอแนะจากเจ้าของโปรเจกต์</h3>
                      <p className="mt-1 wrap-break-word whitespace-pre-wrap">{application.rejection_feedback}</p>
                    </div>
                  )}
                  {status === "PENDING" && <CancelApplication applicationId={application.application_id} />}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
