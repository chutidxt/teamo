import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getProject } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "@/components/page-heading";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
export default async function Team({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  await requireUser(`/projects/${id}/team`);
  const project = await getProject(id);
  if (!project) notFound();
  const db = await createClient();
  const { data: members, error } = await db.rpc("team_members", {
    target_project_id: id,
  });
  if (error) notFound();
  return (
    <main id="main" className="mx-auto max-w-4xl px-5 py-12">
      <PageHeading
        eyebrow="BETTER TOGETHER"
        title="ทีมของเรา"
        description={project.title}
      >
        <Link
          className={buttonVariants({ variant: "outline" })}
          href={`/projects/${id}`}
        >
          กลับไปโปรเจกต์
        </Link>
      </PageHeading>
      <p className="text-muted-foreground mb-5 text-sm">
        {members.length} คน · สมาชิกมาจากใบสมัครที่ได้รับเลือกและเจ้าของโปรเจกต์
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        {members.map((m) => (
          <article
            key={m.user_id}
            className="bg-card space-y-4 rounded-xl border p-6"
          >
            <span className="bg-secondary text-primary grid size-12 place-items-center rounded-lg">
              <Users className="size-5" />
            </span>
            <h2 className="text-lg font-semibold">
              {m.first_name} {m.last_name}
            </h2>
            <Badge>{m.position_name}</Badge>
            <p className="text-muted-foreground text-sm leading-7 break-words">
              ติดต่อ: {m.contact_info || "ยังไม่ได้เพิ่มช่องทางติดต่อ"}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
}
