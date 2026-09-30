import Link from "next/link";
import { Pencil, UserRound } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "@/components/page-heading";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { statusLabels } from "@/lib/labels";
export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const { profile } = await requireUser("/profile");
  const db = await createClient();
  const [department, skills] = await Promise.all([
    db
      .from("departments")
      .select("*")
      .eq("department_id", profile!.department_id)
      .single(),
    db
      .from("user_skills")
      .select("*, skills(*)")
      .eq("user_id", profile!.user_id),
  ]);
  if (department.error || skills.error) throw new Error("โหลดโปรไฟล์ไม่สำเร็จ");
  return (
    <main id="main" className="mx-auto max-w-3xl px-5 py-12">
      <PageHeading
        eyebrow="YOUR PROFILE"
        title="พื้นที่เล่าเรื่องของคุณ"
        description="โปรไฟล์ช่วยให้เจ้าของโปรเจกต์รู้จักคุณก่อนเริ่มทำงานด้วยกัน"
      >
        <Link
          href="/profile/edit"
          className={buttonVariants({ variant: "outline" })}
        >
          <Pencil className="size-4" />
          แก้ไขโปรไฟล์
        </Link>
      </PageHeading>
      <Notice
        success={(await searchParams).saved ? "บันทึกโปรไฟล์แล้ว" : undefined}
      />
      <section className="bg-card mt-5 space-y-6 rounded-xl border p-7">
        <div className="flex items-center gap-4">
          <span className="bg-secondary text-primary grid size-16 shrink-0 place-items-center rounded-xl">
            <UserRound className="size-7" />
          </span>
          <div>
            <h2 className="text-2xl font-semibold">
              {profile!.first_name} {profile!.last_name}
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              {department.data.department_name} · {department.data.faculty_name}
            </p>
          </div>
        </div>
        <dl className="grid gap-5 border-t pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground mb-1">รหัสนักศึกษา</dt>
            <dd>{profile!.student_id}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground mb-1">อีเมล</dt>
            <dd className="break-all">{profile!.email}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground mb-1">เกี่ยวกับคุณ</dt>
            <dd className="leading-7 whitespace-pre-wrap">
              {profile!.bio || "ยังไม่ได้แนะนำตัว"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground mb-1">ช่องทางติดต่อ</dt>
            <dd className="break-words">
              {profile!.contact_info || "ยังไม่ได้เพิ่ม"}
            </dd>
          </div>
        </dl>
        <div className="border-t pt-5">
          <h3 className="mb-4 font-semibold">Skill</h3>
          <div className="flex flex-wrap gap-2">
            {skills.data.length ? (
              skills.data.map((s) => (
                <Badge key={s.skill_id}>
                  {s.skills?.skill_name} · {statusLabels[s.skill_level]}
                </Badge>
              ))
            ) : (
              <p className="text-muted-foreground text-sm">
                ยังไม่มี Skill เพิ่มได้ในหน้าแก้ไขโปรไฟล์
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
