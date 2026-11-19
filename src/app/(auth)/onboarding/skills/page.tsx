import { redirect } from "next/navigation";
import { getMyProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { OnboardingHeader } from "../onboarding-header";
import { SkillsForm } from "./skills-form";

export default async function OnboardingSkillsPage() {
  const userId = await requireUser();
  if (!(await getMyProfile())) redirect("/onboarding");

  const supabase = await createClient();
  const [{ data: skills }, { data: mine }] = await Promise.all([
    supabase.from("skills").select("*").order("category").order("skill_name"),
    supabase.from("user_skills").select("skill_id, skill_level").eq("user_id", userId),
  ]);
  const current = Object.fromEntries((mine ?? []).map((s) => [s.skill_id, s.skill_level]));

  return (
    <div className="flex flex-col gap-6">
      <OnboardingHeader
        step={2}
        title="What can you bring to a team?"
        description="Choose at least one skill and your level."
      />
      <SkillsForm skills={skills ?? []} current={current} />
    </div>
  );
}
