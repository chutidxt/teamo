import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state";
import { createClient } from "@/lib/supabase/server";

export async function ProjectMembers({ projectId }: { projectId: string }) {
  const supabase = await createClient();
  const { data: members, error } = await supabase.from("project_members")
    .select("application_id, user_id, position_name, is_owner")
    .eq("project_id", projectId)
    .order("is_owner", { ascending: false }).order("accepted_at").order("application_id");
  const ids = [...new Set(members?.flatMap(({ user_id }) => user_id ? [user_id] : []))];
  const profiles = ids.length
    ? await supabase.from("public_profiles").select("user_id, first_name, last_name")
      .in("user_id", ids)
    : null;
  const byUser = new Map(profiles?.data?.map((profile) => [profile.user_id, profile]));

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">สมาชิกทีม</h2>
      {error || profiles?.error ? <Card role="alert">โหลดสมาชิกทีมไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</Card>
        : !members?.length ? <EmptyState title="ยังไม่มีสมาชิกทีม" />
          : <ul className="grid gap-3 sm:grid-cols-2">
            {members.map((member) => {
              const profile = byUser.get(member.user_id);
              const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ");
              return (
                <li key={member.application_id} className="min-w-0">
                  <Card className="flex h-full flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="wrap-break-word font-semibold">{name || "สมาชิกทีม"}</h3>
                      <p className="text-sm text-gray-text">{member.position_name ?? "ไม่ระบุตำแหน่ง"}</p>
                    </div>
                    {member.is_owner && <Badge tone="dark">เจ้าของโปรเจกต์</Badge>}
                  </Card>
                </li>
              );
            })}
          </ul>}
    </section>
  );
}
