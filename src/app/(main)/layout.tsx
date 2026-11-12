import { Navbar } from "@/components/layout/navbar";
import { requireProfile } from "@/lib/auth";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();

  return (
    <>
      <Navbar displayName={profile.first_name} avatarUrl={profile.profile_image_url} />
      <main className="mx-auto w-full max-w-6xl px-4 py-10">{children}</main>
    </>
  );
}
