import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { applications, counts } from "@/lib/data";
import { PageHeading } from "@/components/page-heading";
import { ProjectCard } from "@/components/project-card";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
export default async function MyProjects() {
  const { user } = await requireUser("/my-projects");
  const db = await createClient();
  const [owned, applied, accepted] = await Promise.all([
    db
      .from("projects")
      .select(
        "*,project_types(*),project_positions(*,positions(*),project_position_skills(*,skills(*)))",
      )
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    applications(user.id),
    counts(),
  ]);
  if (owned.error) throw new Error("โหลดโปรเจกต์ไม่สำเร็จ");
  const joinedIds = [
    ...new Set(
      applied
        .filter((a) => a.application_status === "ACCEPTED")
        .map((a) => a.project_positions.project_id),
    ),
  ];
  const joined = joinedIds.length
    ? await db
        .from("projects")
        .select(
          "*,project_types(*),project_positions(*,positions(*),project_position_skills(*,skills(*)))",
        )
        .in("project_id", joinedIds)
    : { data: [], error: null };
  if (joined.error) throw new Error("โหลดทีมไม่สำเร็จ");
  return (
    <main id="main" className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
      <PageHeading
        eyebrow="YOUR TEAM SPACE"
        title="สิ่งที่เรากำลังสร้างด้วยกัน"
        description="โปรเจกต์ที่คุณเริ่ม และทีมที่คุณได้เป็นส่วนหนึ่ง"
      >
        <Link href="/projects/new" className={buttonVariants()}>
          <Plus className="size-4" />
          สร้างโปรเจกต์
        </Link>
      </PageHeading>
      {[
        { title: "โปรเจกต์ที่ฉันเป็นเจ้าของ", list: owned.data ?? [] },
        { title: "ทีมที่ฉันเข้าร่วม", list: joined.data ?? [] },
      ].map((section) => (
        <section key={section.title} className="mb-10">
          <h2 className="mb-5 text-xl font-semibold">
            {section.title}{" "}
            <span className="text-muted-foreground text-sm">
              ({section.list.length})
            </span>
          </h2>
          {section.list.length ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {section.list.map((p) => (
                <ProjectCard
                  key={p.project_id}
                  project={p}
                  accepted={accepted}
                />
              ))}
            </div>
          ) : (
            <EmptyState title="พื้นที่สำหรับจุดเริ่มต้นใหม่">
              สร้างโปรเจกต์ หรือสมัครตำแหน่งที่สนใจ
              เมื่อได้รับเลือกทีมจะแสดงที่นี่
            </EmptyState>
          )}
        </section>
      ))}
    </main>
  );
}
