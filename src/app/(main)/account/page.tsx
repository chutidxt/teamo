import { ButtonLink, Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { signOut } from "./actions";

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const params = await searchParams;
  const profile = await requireProfile();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-bold">My Account</h1>

      <Card className="flex flex-wrap items-center gap-4">
        {profile.profile_image_url ? (
          <img src={profile.profile_image_url} alt="" className="size-16 rounded-full object-cover" />
        ) : (
          <span className="flex size-16 items-center justify-center rounded-full bg-gray-bg text-lg font-semibold text-gray-text">
            {profile.first_name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="flex flex-col">
          <p className="text-lg font-semibold">
            {profile.first_name} {profile.last_name}
          </p>
          <p className="text-sm text-gray-text">Student ID {profile.student_id}</p>
        </div>
        <ButtonLink href="/account/edit" variant="outline" size="sm" className="ml-auto">
          Edit Profile
        </ButtonLink>
      </Card>

      {params.logout === "failed" && <p role="alert" className="text-sm text-danger">We could not log you out. Please try again.</p>}
      <form action={signOut}>
        <Button type="submit" variant="outline">
          Log out
        </Button>
      </form>
    </div>
  );
}
