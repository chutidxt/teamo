import { redirect } from "next/navigation";
import { getMyProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SkillsForm } from "./skills-form";

export default async function OnboardingSkillsPage() {
  const userId = await requireUser();
  if (!(await getMyProfile())) redirect("/onboarding");

  const supabase = await createClient();
  const [{ data: skills }, { data: mine }] = await Promise.all([
    supabase.from("skills").select("*").order("skill_name"),
    supabase.from("user_skills").select("skill_id, skill_level").eq("user_id", userId),
  ]);
  const current = Object.fromEntries((mine ?? []).map((s) => [s.skill_id, s.skill_level]));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-gray-text">Step 2 of 2</p>
        <h1 className="text-3xl font-bold">What can you bring to a team?</h1>
        <p className="mt-1 text-gray-text">Choose at least one skill and your level.</p>
      </div>
      <SkillsForm skills={skills ?? []} current={current} />
    </div>
  );
}
