import { requireProfile } from "@/lib/auth";
import { bangkokToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { ButtonLink } from "@/components/ui/button";
import { ProjectForm } from "@/components/projects/project-form";
import { createProject } from "./actions";

const BACK = {
  explore: { href: "/explore", label: "← Explore" },
  "my-projects": { href: "/my-projects", label: "← My Projects" },
} as const;

export default async function CreateProjectPage({ searchParams }: PageProps<"/projects/new">) {
  await requireProfile();
  const { from } = await searchParams;
  const back = BACK[from === "explore" ? "explore" : "my-projects"];

  const supabase = await createClient();
  const [types, positions, skills] = await Promise.all([
    supabase.from("project_types").select("project_type_id, type_name").order("type_name"),
    supabase.from("positions").select("position_id, position_name, category").order("category").order("position_name"),
    supabase.from("skills").select("skill_id, skill_name, category").order("category").order("skill_name"),
  ]);
  if (types.error || positions.error || skills.error) throw new Error("Could not load the project form options.");

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div>
          <ButtonLink variant="ghost" className="-ml-4" href={back.href}>
            {back.label}
          </ButtonLink>
        </div>
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Create</p>
        <h1 className="text-4xl font-bold">Create new project</h1>
        <p className="mt-2 text-gray-text">Describe your project and the people you need.</p>
      </div>
      <ProjectForm
        action={createProject}
        today={bangkokToday()}
        backHref={back.href}
        types={(types.data ?? []).map((t) => ({ id: t.project_type_id, name: t.type_name }))}
        positions={(positions.data ?? []).map((p) => ({ id: p.position_id, name: p.position_name, group: p.category }))}
        skills={(skills.data ?? []).map((s) => ({ id: s.skill_id, name: s.skill_name, group: s.category }))}
      />
    </div>
  );
}
