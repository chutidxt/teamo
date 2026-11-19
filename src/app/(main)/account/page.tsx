import { Card } from "@/components/ui/card";
import { LogOutIcon } from "@/components/ui/icons";
import { SubmitButton } from "@/components/ui/submit-button";
import type { SelectedSkill } from "@/components/ui/skills-input";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SkillLevel } from "@/types/app";
import { AccountProfile } from "./account-profile";
import { signOut } from "./actions";

export default async function AccountPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const [{ data: departments, error: departmentsError }, { data: skills, error: skillsError }, { data: mine, error: mineError }] = await Promise.all([
    supabase.from("departments").select("*").order("faculty_name").order("department_name"),
    supabase.from("skills").select("*").order("category").order("skill_name"),
    supabase.from("user_skills").select("skill_id, skill_level").eq("user_id", profile.user_id),
  ]);
  if (departmentsError || skillsError || mineError) throw new Error("Could not load your account details.");

  // เรียงตามชื่อ Skill (ลำดับเดียวกับรายการ skills) ให้ลำดับคงที่ทุกครั้งที่เปิดหน้า
  const levels = new Map((mine ?? []).map((s) => [s.skill_id, s.skill_level as SkillLevel]));
  const mySkills: SelectedSkill[] = (skills ?? []).flatMap((s) => {
    const level = levels.get(s.skill_id);
    return level ? [{ skillId: s.skill_id, level }] : [];
  });

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <AccountProfile profile={profile} departments={departments ?? []} skills={skills ?? []} mySkills={mySkills} />

      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold">Signed in as</p>
          <p className="text-sm text-gray-text [overflow-wrap:anywhere]">{profile.email}</p>
        </div>
        <form action={signOut}>
          <SubmitButton variant="outline" pendingLabel="Logging out…" className="w-full sm:w-auto">
            <LogOutIcon className="size-4" />
            Log out
          </SubmitButton>
        </form>
      </Card>

    </div>
  );
}
