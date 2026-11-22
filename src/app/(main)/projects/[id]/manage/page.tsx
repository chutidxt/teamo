import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { bangkokToday } from "@/lib/dates";
import { fullName } from "@/lib/format";
import { getProjectRecruitment, getRecruitingSwitchState } from "@/lib/project-display";
import { createClient } from "@/lib/supabase/server";
import { loadApplicationProject } from "../application-project";
import { ApplicantBoard } from "./applicant-board";
import { EndedNotice } from "./ended-notice";
import { EndProjectZone } from "./end-project-zone";
import { ManageSummary } from "./manage-summary";
import { ManageTabs } from "./manage-tabs";
import { RecruitingSwitch } from "./recruiting-switch";
import { TeamPanel } from "./team-panel";
import { trustedImageUrl } from "@/lib/storage/r2";

export default async function ManageProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const userId = await requireUser();
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await loadApplicationProject(id);
  if (!data) return <Card role="alert">Could not load this project. Refresh this page to try again.</Card>;
  const { project, positions } = data;
  if (project.created_by !== userId) notFound();

  const supabase = await createClient();
  const [applications, skillRows, members, owner] = await Promise.all([
    supabase.from("applications")
      .select(`
        application_id, user_id, project_position_id, application_status, message, applied_at, accepted_at, rejection_feedback,
        users(first_name, last_name, bio, contact_info, departments(department_name),
          user_skills(skill_level, skills(skill_id, skill_name)))
      `)
      .eq("project_id", id).neq("user_id", userId)
      .order("applied_at", { ascending: false }).order("application_id", { ascending: false }),
    supabase.from("project_positions")
      .select("project_position_id, project_position_skills(skills(skill_id, skill_name))")
      .eq("project_id", id),
    supabase.from("project_members")
      .select("application_id, user_id, position_name, is_owner")
      .eq("project_id", id)
      .order("is_owner", { ascending: false }).order("accepted_at").order("application_id"),
    project.created_by
      ? supabase.from("public_profiles").select("first_name, last_name").eq("user_id", project.created_by).maybeSingle()
      : Promise.resolve(null),
  ]);

  const profileIds = [...new Set([
    ...(members.data ?? []).flatMap(({ user_id }) => (user_id ? [user_id] : [])),
    ...(applications.data ?? []).map(({ user_id }) => user_id),
  ])];
  const profiles = profileIds.length
    ? await supabase.from("public_profiles").select("user_id, first_name, last_name, department_name, profile_image_url").in("user_id", profileIds)
    : null;
  const profileByUser = new Map(profiles?.data?.map((profile) => [profile.user_id, profile]));

  const skillsByPosition = new Map(skillRows.data?.map((row) => [
    row.project_position_id,
    row.project_position_skills.flatMap(({ skills }) => (skills ? [skills] : [])),
  ]));

  const boardPositions = positions.flatMap((p) => p.project_position_id ? [{
    id: p.project_position_id,
    name: p.position_name ?? "Unnamed position",
    required: p.required_count ?? 0,
    accepted: p.accepted_count ?? 0,
    skills: (skillsByPosition.get(p.project_position_id) ?? []).map((s) => s.skill_name).sort(),
  }] : []);

  const rows = (applications.data ?? []).map((row) => {
    const profile = profileByUser.get(row.user_id);
    const recommended = skillsByPosition.get(row.project_position_id) ?? [];
    const recommendedIds = new Set(recommended.map((s) => s.skill_id));
    const skills = row.users?.user_skills.flatMap(({ skills, skill_level }) => (skills ? [{ id: skills.skill_id, name: skills.skill_name, level: skill_level }] : [])) ?? [];
    return {
      id: row.application_id,
      positionId: row.project_position_id,
      status: row.application_status,
      appliedAt: row.applied_at,
      acceptedAt: row.accepted_at,
      message: row.message,
      feedback: row.rejection_feedback,
      name: row.users ? `${row.users.first_name} ${row.users.last_name}` : fullName(profile) || "Applicant profile unavailable",
      department: row.users?.departments?.department_name ?? profile?.department_name ?? null,
      bio: row.users?.bio ?? null,
      contact: row.users?.contact_info ?? null,
      skills: skills.map(({ name, level }) => ({ name, level })),
      matched: skills.filter((s) => recommendedIds.has(s.id)).map((s) => s.name).sort(),
      recommended: recommended.map((skill) => skill.skill_name).sort(),
      recommendedCount: recommended.length,
      imageUrl: trustedImageUrl(profile?.profile_image_url),
    };
  });

  const teamMembers = (members.data ?? []).map((member) => {
    const profile = profileByUser.get(member.user_id);
    return {
      id: member.application_id ?? member.user_id ?? "",
      name: fullName(profile) || "Team member",
      positionName: member.position_name ?? "Not specified",
      department: profile?.department_name ?? null,
      imageUrl: trustedImageUrl(profile?.profile_image_url),
      isOwner: Boolean(member.is_owner),
    };
  });

  const today = bangkokToday();
  const recruiting = getRecruitingSwitchState(project, positions, today);
  const { kind, label } = getProjectRecruitment(project, positions);
  const final = project.project_status === "COMPLETED" || project.project_status === "CANCELLED";
  const pendingCount = rows.filter((r) => r.status === "PENDING").length;
  const loadFailed = applications.error || skillRows.error || members.error || profiles?.error;

  return (
    <section className="flex flex-col gap-4 sm:gap-5">
      <div><ButtonLink variant="ghost" className="-ml-4" href="/my-projects">← My Projects</ButtonLink></div>
      <ManageSummary project={{
        id, title: project.title ?? "Untitled project", description: project.description,
        typeName: project.type_name, statusLabel: label, kind, ownerName: fullName(owner?.data),
        members: teamMembers.length, maxMembers: project.max_members ?? 0, eventDate: project.event_date, deadline: project.deadline,
        deadlinePassed: recruiting.deadlinePassed, eventPassed: recruiting.eventPassed,
      }} />
      {recruiting.switchable ? (
        <RecruitingSwitch projectId={id} accepting={recruiting.accepting} full={recruiting.full}
          deadlinePassed={recruiting.deadlinePassed} text={recruiting.text} />
      ) : final && (project.project_status === "COMPLETED" || project.project_status === "CANCELLED") && <EndedNotice status={project.project_status} />}
      {loadFailed ? <Card role="alert">Could not load applicants and team members. Refresh this page to try again.</Card> : (
        <ManageTabs
          initial={tab === "team" ? "team" : "applicants"} pending={pendingCount}
          applicants={<ApplicantBoard projectId={id} positions={boardPositions} applications={rows} canDecide={!final} />}
          team={<TeamPanel projectId={id} members={teamMembers} maxMembers={project.max_members ?? 0} applicants={rows}
            needs={boardPositions.map((p) => ({ name: p.name, remaining: p.required - p.accepted }))} />}
        />
      )}
      <EndProjectZone projectId={id} pending={pendingCount} status={project.project_status ?? "OPEN"} />
    </section>
  );
}
