import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { redirect } from "next/navigation";
import { isConfigured } from "@/lib/env";
import {
  browseProjects,
  counts,
  references,
  type BrowseFilters,
} from "@/lib/data";
import { PageHeading } from "@/components/page-heading";
import { ProjectCard } from "@/components/project-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { statusLabels } from "@/lib/labels";
import { PROJECT_STATUSES } from "@/lib/project-rules";
import { parseBrowseFilters } from "@/lib/validation";

export default async function Projects({
  searchParams,
}: {
  searchParams: Promise<BrowseFilters>;
}) {
  if (!isConfigured()) redirect("/setup");
  const filters = parseBrowseFilters(await searchParams);
  const [result, ref, accepted] = await Promise.all([
    browseProjects(filters),
    references(),
    counts(),
  ]);
  function pageUrl(page: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters))
      if (value && key !== "page") params.set(key, value);
    params.set("page", String(page));
    return `/projects?${params}`;
  }
  return (
    <main id="main" className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
      <PageHeading
        eyebrow="FIND YOUR PEOPLE"
        title="โปรเจกต์ที่อยากทำ คนที่อยากเจอ"
        description="เลือกจากความสนใจ ตำแหน่ง หรือ Skill แล้วค้นหาทีมที่เหมาะกับคุณ"
      >
        <Link href="/projects/new" className={buttonVariants()}>
          <Plus className="size-4" />
          สร้างโปรเจกต์
        </Link>
      </PageHeading>
      <form
        className="bg-card mb-8 space-y-4 rounded-xl border p-5"
        role="search"
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Field htmlFor="q" label="ค้นหาโปรเจกต์">
            <Input
              id="q"
              name="q"
              defaultValue={filters.q}
              maxLength={120}
              placeholder="ไอเดียหรือชื่อโปรเจกต์ที่สนใจ"
            />
          </Field>
          <div className="flex items-end">
            <Button type="submit">
              <Search className="size-4" />
              ค้นหา
            </Button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field htmlFor="type" label="ประเภท">
            <Select id="type" name="type" defaultValue={filters.type ?? ""}>
              <option value="">ทุกประเภท</option>
              {ref.types.map((t) => (
                <option key={t.project_type_id} value={t.project_type_id}>
                  {statusLabels[t.type_name] ?? t.type_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field htmlFor="status" label="สถานะ">
            <Select
              id="status"
              name="status"
              defaultValue={filters.status ?? ""}
            >
              <option value="">ทุกสถานะ</option>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabels[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field htmlFor="role" label="ตำแหน่ง">
            <Select id="role" name="role" defaultValue={filters.role ?? ""}>
              <option value="">ทุกตำแหน่ง</option>
              {ref.positions.map((p) => (
                <option key={p.position_id} value={p.position_id}>
                  {p.position_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field htmlFor="skill" label="Skill">
            <Select id="skill" name="skill" defaultValue={filters.skill ?? ""}>
              <option value="">ทุก Skill</option>
              {ref.skills.map((s) => (
                <option key={s.skill_id} value={s.skill_id}>
                  {s.skill_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field htmlFor="deadline" label="ปิดรับภายในวันที่">
            <Input
              id="deadline"
              name="deadline"
              type="date"
              defaultValue={filters.deadline}
            />
          </Field>
        </div>
        <Link
          href="/projects"
          className="text-muted-foreground inline-flex min-h-11 items-center text-sm underline"
        >
          ล้างตัวกรอง
        </Link>
      </form>
      <p className="text-muted-foreground mb-5 text-sm">
        พบ {result.count} โปรเจกต์
      </p>
      {result.projects.length ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {result.projects.map((p) => (
            <ProjectCard key={p.project_id} project={p} accepted={accepted} />
          ))}
        </div>
      ) : (
        <EmptyState title="ยังไม่เจอโปรเจกต์ที่ตรงกัน">
          ลองเปลี่ยนตัวกรอง หรือเริ่มสร้างโปรเจกต์แรกของคุณ
        </EmptyState>
      )}
      <nav
        aria-label="หน้าผลการค้นหา"
        className="mt-8 flex items-center justify-center gap-5"
      >
        {result.page > 1 && (
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={pageUrl(result.page - 1)}
          >
            ก่อนหน้า
          </Link>
        )}
        <span className="text-muted-foreground text-sm">
          หน้า {result.page}
        </span>
        {result.page * 12 < result.count && (
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={pageUrl(result.page + 1)}
          >
            ถัดไป
          </Link>
        )}
      </nav>
    </main>
  );
}
