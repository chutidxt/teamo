import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { applications } from "@/lib/data";
import { PageHeading } from "@/components/page-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionForm } from "@/components/action-form";
import { cancelApplication } from "@/app/actions";
import { dateLabel, statusLabels } from "@/lib/labels";
export default async function Applications({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; status?: string }>;
}) {
  const { user } = await requireUser("/applications");
  const all = await applications(user.id);
  const filter = (await searchParams).status;
  const list = filter
    ? all.filter((a) => a.application_status === filter)
    : all;
  return (
    <main id="main" className="mx-auto max-w-4xl px-5 py-12">
      <PageHeading
        eyebrow="YOUR NEXT OPPORTUNITY"
        title="ใบสมัครของฉัน"
        description="ทุกโอกาสที่คุณเลือกเริ่มต้น ติดตามผลได้ที่นี่"
      />
      <Notice
        success={
          (await searchParams).submitted
            ? "ส่งใบสมัครแล้ว รอเจ้าของโปรเจกต์พิจารณา"
            : undefined
        }
      />
      <nav aria-label="กรองสถานะใบสมัคร" className="my-6 flex flex-wrap gap-2">
        {["", "PENDING", "ACCEPTED", "REJECTED", "CANCELLED"].map((s) => (
          <Link
            key={s}
            href={`/applications${s ? `?status=${s}` : ""}`}
            aria-current={(filter ?? "") === s ? "page" : undefined}
            className={`min-h-11 rounded-lg border px-4 py-3 text-sm ${(filter ?? "") === s ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            {s ? statusLabels[s] : "ทั้งหมด"}
          </Link>
        ))}
      </nav>
      {list.length ? (
        <div className="space-y-5">
          {list.map((a) => (
            <article
              key={a.application_id}
              className="bg-card space-y-4 rounded-xl border p-6"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <Link
                    className="text-primary text-lg font-semibold"
                    href={`/projects/${a.project_positions.projects.project_id}`}
                  >
                    {a.project_positions.projects.title}
                  </Link>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {a.project_positions.positions?.position_name}
                  </p>
                </div>
                <Badge>{statusLabels[a.application_status]}</Badge>
              </div>
              <p className="text-sm leading-7 break-words whitespace-pre-wrap">
                {a.message}
              </p>
              <p className="text-muted-foreground text-xs">
                สมัคร {dateLabel(a.applied_at)}
                {a.accepted_at && ` · ได้รับเลือก ${dateLabel(a.accepted_at)}`}
              </p>
              {a.application_status === "PENDING" && (
                <ActionForm action={cancelApplication}>
                  <input
                    type="hidden"
                    name="application_id"
                    value={a.application_id}
                  />
                  <SubmitButton variant="outline">ยกเลิกใบสมัคร</SubmitButton>
                </ActionForm>
              )}
              {a.application_status === "ACCEPTED" && (
                <Link
                  className="text-primary inline-flex min-h-11 items-center text-sm font-semibold"
                  href={`/projects/${a.project_positions.projects.project_id}/team`}
                >
                  พบเพื่อนร่วมทีม →
                </Link>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="ยังไม่มีใบสมัครในหมวดนี้">
          <Link
            className="text-primary inline-flex min-h-11 items-center"
            href="/projects"
          >
            ไปค้นหาโปรเจกต์ที่สนใจ →
          </Link>
        </EmptyState>
      )}
    </main>
  );
}
