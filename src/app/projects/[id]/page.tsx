import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import {
  CalendarDays,
  Users,
  ArrowLeft,
  Pencil,
  ClipboardList,
} from "lucide-react";
import { currentUser } from "@/lib/auth";
import { isConfigured } from "@/lib/env";
import { getProject, counts, requestTime } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { dateLabel, statusLabels } from "@/lib/labels";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Field, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionForm } from "@/components/action-form";
import { applyForPosition } from "@/app/actions";

export default async function ProjectDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  if (!isConfigured()) redirect("/setup");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [project, account, accepted] = await Promise.all([
    getProject(id),
    currentUser(),
    counts(),
  ]);
  if (!project) notFound();
  const db = await createClient();
  const isOwner = account?.user.id === project.owner_id;
  const { data: ownApplications, error } = account
    ? await db
        .from("applications")
        .select("*")
        .eq("user_id", account.user.id)
        .in(
          "project_position_id",
          project.project_positions.map((p) => p.project_position_id),
        )
    : { data: [], error: null };
  if (error) throw new Error("โหลดสถานะใบสมัครไม่สำเร็จ");
  const isMember = ownApplications?.some(
    (a) => a.application_status === "ACCEPTED",
  );
  const { data: owner } = account
    ? await db
        .from("users")
        .select("first_name,last_name")
        .eq("user_id", project.owner_id)
        .maybeSingle()
    : { data: null };
  return (
    <main id="main" className="mx-auto max-w-6xl px-5 py-10 lg:px-8">
      <Link
        href="/projects"
        className="text-muted-foreground mb-6 inline-flex min-h-11 items-center gap-2 text-sm"
      >
        <ArrowLeft className="size-4" />
        ค้นหาโปรเจกต์
      </Link>
      <Notice
        success={(await searchParams).saved ? "บันทึกโปรเจกต์แล้ว" : undefined}
      />
      <div className="mt-5 grid items-start gap-8 lg:grid-cols-[1.5fr_0.8fr]">
        <div>
          <div className="mb-5 flex flex-wrap gap-2">
            <Badge>
              {statusLabels[project.project_types?.type_name ?? "GENERAL"]}
            </Badge>
            <Badge variant="secondary">
              {statusLabels[project.project_status]}
            </Badge>
          </div>
          <h1 className="text-3xl leading-snug font-bold sm:text-4xl">
            {project.title}
          </h1>
          <p className="text-muted-foreground mt-4 text-sm">
            เจ้าของโปรเจกต์:{" "}
            {owner
              ? `${owner.first_name} ${owner.last_name}`
              : "เข้าสู่ระบบเพื่อดูชื่อเจ้าของ"}
          </p>
          <section className="bg-card mt-8 rounded-xl border p-6">
            <h2 className="mb-4 text-lg font-semibold">
              สิ่งที่เราจะทำด้วยกัน
            </h2>
            <p className="text-sm leading-8 break-words whitespace-pre-wrap">
              {project.description}
            </p>
          </section>
          <section className="mt-9">
            <h2 className="mb-2 text-2xl font-bold">ทีมกำลังหาใคร</h2>
            <p className="text-muted-foreground mb-5 text-sm">
              สมัครผ่านตำแหน่ง เจ้าของจะพิจารณาข้อความและโปรไฟล์ของคุณ
            </p>
            <div className="space-y-5">
              {project.project_positions.map((p) => {
                const remaining =
                  p.required_count - (accepted.get(p.project_position_id) ?? 0);
                const prior = ownApplications?.find(
                  (a) => a.project_position_id === p.project_position_id,
                );
                const open =
                  project.project_status === "OPEN" &&
                  p.position_status === "OPEN" &&
                  new Date(project.deadline).getTime() > requestTime() &&
                  remaining > 0;
                return (
                  <article
                    key={p.project_position_id}
                    className="bg-card rounded-xl border p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-lg font-semibold">
                        {p.positions?.position_name}
                      </h3>
                      <Badge>
                        {open
                          ? `รับอีก ${remaining} คน`
                          : statusLabels[p.position_status] === "เปิดรับทีม"
                            ? "ปิดรับสมัคร"
                            : statusLabels[p.position_status]}
                      </Badge>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {p.project_position_skills.map((s) => (
                        <Badge key={s.skill_id} variant="secondary">
                          {s.skills?.skill_name}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-muted-foreground mt-3 text-xs">
                      Skill เป็นสิ่งที่อยากให้มี ไม่มี Skill ตรงก็สมัครได้
                    </p>
                    <div className="mt-5">
                      {isOwner ? (
                        <p className="text-muted-foreground text-sm">
                          คุณเป็นเจ้าของโปรเจกต์ จัดการผู้สมัครได้จาก Applicant
                          Board
                        </p>
                      ) : prior ? (
                        <Notice
                          success={`ใบสมัครของคุณ: ${statusLabels[prior.application_status]}`}
                        />
                      ) : isMember ? (
                        <Notice success="คุณเป็นสมาชิกทีมนี้แล้ว" />
                      ) : !open ? (
                        <p className="text-muted-foreground text-sm">
                          ตำแหน่งนี้ปิดรับหรือเลยกำหนดสมัครแล้ว
                        </p>
                      ) : !account ? (
                        <Link
                          className={buttonVariants({ variant: "outline" })}
                          href={`/login?next=${encodeURIComponent(`/projects/${id}`)}`}
                        >
                          เข้าสู่ระบบเพื่อสมัครตำแหน่ง
                        </Link>
                      ) : !account.profile ? (
                        <Link className={buttonVariants()} href="/profile/edit">
                          สร้างโปรไฟล์ก่อนสมัคร
                        </Link>
                      ) : (
                        <ActionForm action={applyForPosition}>
                          <input
                            type="hidden"
                            name="project_position_id"
                            value={p.project_position_id}
                          />
                          <Field
                            htmlFor={`message_${p.project_position_id}`}
                            label="แนะนำตัวให้ทีมรู้จัก"
                            help="บอกเหตุผลที่สนใจ และสิ่งที่คุณอยากช่วยทีม"
                          >
                            <Textarea
                              id={`message_${p.project_position_id}`}
                              name="message"
                              required
                              maxLength={2000}
                              placeholder="อยากร่วมโปรเจกต์นี้เพราะ…"
                            />
                          </Field>
                          <SubmitButton>ส่งใบสมัครตำแหน่งนี้</SubmitButton>
                        </ActionForm>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
        <aside className="bg-secondary/60 space-y-6 rounded-xl border p-6 lg:sticky lg:top-28">
          <h2 className="font-semibold">ก่อนเริ่มต้นด้วยกัน</h2>
          <div className="flex items-start gap-3">
            <CalendarDays className="text-primary mt-1 size-5" />
            <div>
              <p className="text-muted-foreground text-xs">ปิดรับสมัคร</p>
              <p className="mt-1 font-semibold">
                {dateLabel(project.deadline)}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Users className="text-primary mt-1 size-5" />
            <div>
              <p className="text-muted-foreground text-xs">ขนาดทีมสูงสุด</p>
              <p className="mt-1 font-semibold">
                {project.max_members} คน รวมเจ้าของ
              </p>
            </div>
          </div>
          {isOwner && (
            <div className="space-y-3 border-t pt-5">
              <Link
                className={buttonVariants({ className: "w-full" })}
                href={`/projects/${id}/applicants`}
              >
                <ClipboardList className="size-4" />
                ดูผู้สมัคร
              </Link>
              <Link
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full",
                })}
                href={`/projects/${id}/edit`}
              >
                <Pencil className="size-4" />
                แก้ไขโปรเจกต์
              </Link>
            </div>
          )}
          {(isOwner || isMember) && (
            <Link
              className={buttonVariants({
                variant: "outline",
                className: "w-full",
              })}
              href={`/projects/${id}/team`}
            >
              สมาชิกทีม
            </Link>
          )}
          <p className="text-muted-foreground text-xs leading-6">
            เมื่อเจ้าของรับใบสมัคร
            คุณจะเป็นสมาชิกทีมและดูช่องทางติดต่อเพื่อนร่วมทีมได้
          </p>
        </aside>
      </div>
    </main>
  );
}
