import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getProject, applications, counts } from "@/lib/data";
import { PageHeading } from "@/components/page-heading";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Select, Field } from "@/components/ui/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionForm } from "@/components/action-form";
import { decideApplication } from "@/app/actions";
import { statusLabels, dateLabel } from "@/lib/labels";

export default async function Applicants({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ position?: string; status?: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user } = await requireUser(`/projects/${id}/applicants`);
  const project = await getProject(id);
  if (!project || project.owner_id !== user.id) notFound();
  const [all, accepted, filters] = await Promise.all([
    applications(undefined, id),
    counts(),
    searchParams,
  ]);
  const list = all.filter(
    (a) =>
      (!filters.position || a.project_position_id === filters.position) &&
      (!filters.status || a.application_status === filters.status),
  );
  return (
    <main id="main" className="mx-auto max-w-4xl px-5 py-12">
      <PageHeading
        eyebrow="MEET YOUR NEXT TEAMMATE"
        title="ผู้สมัครของโปรเจกต์"
        description={project.title}
      >
        <Link
          href={`/projects/${id}`}
          className={buttonVariants({ variant: "outline" })}
        >
          กลับไปโปรเจกต์
        </Link>
      </PageHeading>
      <form className="bg-card mb-6 grid items-end gap-4 rounded-xl border p-5 sm:grid-cols-[1fr_1fr_auto]">
        <Field htmlFor="position" label="ตำแหน่ง">
          <Select
            id="position"
            name="position"
            defaultValue={filters.position ?? ""}
          >
            <option value="">ทุกตำแหน่ง</option>
            {project.project_positions.map((p) => (
              <option key={p.project_position_id} value={p.project_position_id}>
                {p.positions?.position_name} (
                {accepted.get(p.project_position_id) ?? 0}/{p.required_count})
              </option>
            ))}
          </Select>
        </Field>
        <Field htmlFor="status" label="สถานะ">
          <Select id="status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">ทุกสถานะ</option>
            {["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"].map((s) => (
              <option key={s} value={s}>
                {statusLabels[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Button type="submit" variant="outline">
          กรองผู้สมัคร
        </Button>
      </form>
      <p className="text-muted-foreground mb-5 text-sm">
        {list.length} ใบสมัคร · เจ้าของเท่านั้นที่พิจารณาได้
      </p>
      {list.length ? (
        <div className="space-y-5">
          {list.map((a) => {
            const full =
              (accepted.get(a.project_position_id) ?? 0) >=
              a.project_positions.required_count;
            return (
              <article
                key={a.application_id}
                className="bg-card space-y-5 rounded-xl border p-6"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">
                      {a.users.first_name} {a.users.last_name}
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {a.project_positions.positions?.position_name} ·{" "}
                      {dateLabel(a.applied_at)}
                    </p>
                  </div>
                  <Badge>{statusLabels[a.application_status]}</Badge>
                </div>
                <p className="text-sm leading-7 break-words whitespace-pre-wrap">
                  {a.message}
                </p>
                <details className="rounded-lg border p-4">
                  <summary className="min-h-11 cursor-pointer text-sm font-semibold">
                    ดูโปรไฟล์และ Skill ของผู้สมัคร
                  </summary>
                  <div className="mt-4 space-y-4 text-sm">
                    <p className="text-muted-foreground">
                      {a.users.departments?.department_name} ·{" "}
                      {a.users.departments?.faculty_name}
                    </p>
                    <p className="leading-7 break-words whitespace-pre-wrap">
                      {a.users.bio || "ยังไม่ได้เพิ่ม Bio"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {a.users.user_skills.map((s) => (
                        <Badge key={s.skill_id} variant="secondary">
                          {s.skills?.skill_name} · {statusLabels[s.skill_level]}
                        </Badge>
                      ))}
                    </div>
                    <p className="break-words">
                      ติดต่อ:{" "}
                      {a.users.contact_info || "ยังไม่ได้เพิ่มช่องทางติดต่อ"}
                    </p>
                  </div>
                </details>
                {a.application_status === "PENDING" && (
                  <div className="flex flex-wrap gap-3">
                    <ActionForm action={decideApplication}>
                      <input
                        type="hidden"
                        name="application_id"
                        value={a.application_id}
                      />
                      <input type="hidden" name="decision" value="ACCEPTED" />
                      <SubmitButton disabled={full}>รับเข้าทีม</SubmitButton>
                    </ActionForm>
                    <ActionForm action={decideApplication}>
                      <input
                        type="hidden"
                        name="application_id"
                        value={a.application_id}
                      />
                      <input type="hidden" name="decision" value="REJECTED" />
                      <SubmitButton variant="outline">
                        ปฏิเสธใบสมัคร
                      </SubmitButton>
                    </ActionForm>
                    {full && (
                      <p className="text-muted-foreground w-full text-xs">
                        ตำแหน่งนี้รับคนครบแล้ว
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState title="ยังไม่มีผู้สมัครในหมวดนี้">
          ลองเปลี่ยนตัวกรอง หรือแชร์ลิงก์โปรเจกต์ให้เพื่อนที่อาจสนใจ
        </EmptyState>
      )}
    </main>
  );
}
