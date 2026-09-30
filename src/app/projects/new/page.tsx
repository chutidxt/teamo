import { requireUser } from "@/lib/auth";
import { references } from "@/lib/data";
import { PageHeading } from "@/components/page-heading";
import { ProjectForm } from "@/components/project-form";
export default async function NewProject() {
  await requireUser("/projects/new");
  return (
    <main id="main" className="mx-auto max-w-3xl px-5 py-12">
      <PageHeading
        eyebrow="BUILD SOMETHING TOGETHER"
        title="ไอเดียของคุณ ทีมของเรา"
        description="เล่าไอเดีย เปิดตำแหน่ง แล้วชวนคนที่มีความตั้งใจเดียวกันมาเริ่มต้น"
      />
      <ProjectForm refData={await references()} />
    </main>
  );
}
