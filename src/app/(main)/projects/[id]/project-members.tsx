import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { UsersIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/state";
import { createClient } from "@/lib/supabase/server";
import { trustedImageUrl } from "@/lib/storage/r2";
import { UserAvatar } from "@/components/ui/user-avatar";

export async function ProjectMembers({ projectId, maxMembers }: { projectId: string; maxMembers: number | null }) {
  const supabase = await createClient();
  const { data: members, error } = await supabase.from("project_members")
    .select("application_id, user_id, position_name, is_owner")
    .eq("project_id", projectId)
    .order("is_owner", { ascending: false }).order("accepted_at").order("application_id");
  const ids = [...new Set(members?.flatMap(({ user_id }) => user_id ? [user_id] : []))];
  const profiles = ids.length
    ? await supabase.from("public_profiles").select("user_id, first_name, last_name, profile_image_url")
      .in("user_id", ids)
    : null;
  const byUser = new Map(profiles?.data?.map((profile) => [profile.user_id, profile]));
  const failed = error || profiles?.error;

  return (
    <section aria-labelledby="project-team" className="flex flex-col gap-3">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="project-team" className="text-xl font-semibold">The team</h2>
        {!failed && <span className="text-sm text-gray-text">{members?.length ?? 0} {members?.length === 1 ? "member" : "members"}</span>}
      </header>
      {failed ? <Card role="alert">Could not load team members. Refresh this page to try again.</Card>
        : !members?.length ? <EmptyState size="compact" icon={<UsersIcon />} title="No team members yet" description="Accepted applicants will appear here." />
          : <ul className="divide-y divide-border">
            {members.map((member) => {
              const profile = byUser.get(member.user_id);
              const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "Team member";
              return (
                <li key={member.application_id} className="flex min-w-0 items-start gap-3 py-4">
                  <UserAvatar name={name} imageUrl={trustedImageUrl(profile?.profile_image_url)} className="size-10 rounded-full bg-gray-bg text-xs font-semibold" />
                  <div className="min-w-0 flex-1">
                    <h3 className="wrap-break-word text-sm font-semibold">{name}</h3>
                    <p className="mt-1 wrap-break-word text-xs leading-5 text-gray-text">Position: {member.position_name ?? "Not specified"}</p>
                    {member.is_owner && <Badge className="mt-2">Owner</Badge>}
                  </div>
                </li>
              );
            })}
          </ul>}
      {!failed && maxMembers !== null && maxMembers > 0 && (
        <div className="mt-3 border-t border-border pt-5">
          <div className="flex flex-wrap justify-between gap-2 text-sm"><span className="font-medium">{(members?.length ?? 0) >= maxMembers ? "Team complete" : "Team capacity"}</span><span className="text-gray-text">{members?.length ?? 0} / {maxMembers}</span></div>
          <progress aria-label="Team members" className="mt-3 block h-1.5 w-full overflow-hidden rounded-full bg-gray-bg [&::-webkit-progress-bar]:bg-gray-bg [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary" max={maxMembers} value={members?.length ?? 0} />
          <p className="mt-3 text-xs leading-5 text-gray-text">Only accepted applicants appear on the team.</p>
        </div>
      )}
    </section>
  );
}
