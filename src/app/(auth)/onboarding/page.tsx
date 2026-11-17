import { redirect } from "next/navigation";
import { getMyProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { OnboardingHeader } from "./onboarding-header";
import { ProfileForm } from "./profile-form";

export default async function OnboardingProfilePage() {
  await requireUser();
  if (await getMyProfile()) redirect("/onboarding/skills");

  const supabase = await createClient();
  const { data: departments } = await supabase
    .from("departments")
    .select("*")
    .order("faculty_name")
    .order("department_name");

  return (
    <div className="flex flex-col gap-6">
      <OnboardingHeader step={1} title="Complete your profile" description="Tell teammates who you are." />
      <ProfileForm departments={departments ?? []} />
    </div>
  );
}
