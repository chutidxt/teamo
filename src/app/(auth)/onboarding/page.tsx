import { redirect } from "next/navigation";
import { getMyProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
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
      <div>
        <p className="text-sm text-gray-text">Step 1 of 2</p>
        <h1 className="text-3xl font-bold">Complete your profile</h1>
        <p className="mt-1 text-gray-text">Tell teammates who you are.</p>
      </div>
      <ProfileForm departments={departments ?? []} />
    </div>
  );
}
