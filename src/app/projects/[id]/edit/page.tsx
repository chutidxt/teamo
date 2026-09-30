import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getProject, references } from "@/lib/data";
import { PageHeading } from "@/components/page-heading";
import { ProjectForm } from "@/components/project-form";
export default async function EditProject({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user } = await requireUser(`/projects/${id}/edit`);
  const project = await getProject(id);
  if (!project || project.owner_id !== user.id) notFound();
  return (
    <main id="main" className="mx-auto max-w-3xl px-5 py-12">
      <PageHeading
        eyebrow="MAKE IT YOURS"
        title="ปรับโปรเจกต์ให้พร้อมไปต่อ"
        description="แก้ไอเดีย ตำแหน่ง จำนวนรับ และสถานะได้ในที่เดียว"
      />
      <ProjectForm refData={await references()} project={project} />
    </main>
  );
}
