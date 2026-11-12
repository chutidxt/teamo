import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EditProfileForm } from "./edit-profile-form";

export default async function EditAccountPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data: departments } = await supabase
    .from("departments")
    .select("*")
    .order("faculty_name")
    .order("department_name");

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link href="/account" className="text-sm text-gray-text underline">
        ← My Account
      </Link>
      <h1 className="text-3xl font-bold">Edit Profile</h1>
      <EditProfileForm profile={profile} departments={departments ?? []} />
    </div>
  );
}
