import Link from "next/link";
import { RecentApplications, type RecentApplication } from "@/components/home/recent-applications";
import { RecommendedCard, type RecommendedCardData } from "@/components/home/recommended-card";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRightIcon, DocumentIcon, PlusIcon, SearchIcon, UsersIcon } from "@/components/ui/icons";
import { requireProfile } from "@/lib/auth";
import { fullName } from "@/lib/format";
import { isOpenPosition } from "@/lib/project-display";
import { recommendProjects, type RecommendCandidate } from "@/lib/recommend";
import { bangkokToday, closesLabel, daysUntil, timeAgo } from "@/lib/relative-time";
import { readAll, readRelated } from "@/lib/supabase/read-related";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const RECENT_APPLICATIONS = 3;
const CLOSES_SOON_DAYS = 3;

export default async function HomePage() {
  const profile = await requireProfile();
  const userId = profile.user_id;
  const supabase = await createClient();

  const [{ data: skillRows }, { data: types }, pending, recent] = await Promise.all([
    supabase.from("user_skills").select("skill_id, skills(skill_name)").eq("user_id", userId),
    supabase.from("project_types").select("project_type_id, type_name").order("type_name"),
    loadPendingDecisions(supabase, userId),
    loadRecentApplications(supabase, userId),
  ]);

  const skillNameById = new Map((skillRows ?? []).map((s) => [s.skill_id, s.skills?.skill_name ?? ""]));
  const recommendations = await loadRecommendations(supabase, userId, skillNameById);
  const mySkillNames = [...skillNameById.values()].filter(Boolean).sort();
  const anyMatch = recommendations.cards.some((c) => c.matchedSkills.length > 0);

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="home-heading" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 id="home-heading" className="text-3xl font-bold min-[520px]:text-4xl">
              Welcome back, {profile.first_name}
            </h1>
            <p className="text-gray-text">Find a project that fits your skills, or check how your applications are going.</p>
          </div>
          <ButtonLink href="/projects/new" variant="primary" className="w-full min-[520px]:w-auto">
            <PlusIcon className="size-5" />
            Create Project
          </ButtonLink>
        </div>

        <form
          role="search"
          action="/explore"
          className="flex flex-wrap gap-3 rounded-xl border border-border bg-pure-white p-4"
        >
          <label htmlFor="home-search" className="sr-only">
            Search projects
          </label>
          <div className="flex min-h-12 min-w-0 flex-[999_1_18rem] items-center gap-2 rounded-lg border border-border bg-pure-white px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
            <SearchIcon className="size-5 shrink-0 text-gray-text" />
            <input
              id="home-search"
              name="q"
              type="search"
              placeholder="Search by project name, position or skill"
              className="min-w-0 flex-1 bg-transparent text-navy outline-none placeholder:text-gray-text"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-12 flex-auto items-center justify-center rounded-lg bg-navy px-6 text-sm font-semibold text-pure-white transition-colors hover:bg-navy/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex-none"
          >
            Search
          </button>
          {(types ?? []).length > 0 && (
            <nav aria-label="Browse by type" className="flex basis-full flex-wrap items-center gap-2">
              <span className="mr-1 text-sm text-gray-text">Browse by type</span>
              {(types ?? []).map((t) => (
                <Link
                  key={t.project_type_id}
                  href={`/explore?type=${t.project_type_id}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium text-navy transition-colors hover:border-primary hover:bg-soft-peach focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {t.type_name}
                </Link>
              ))}
            </nav>
          )}
        </form>
      </section>

      {pending.total > 0 && (
        <section
          aria-label="Applicants waiting for your decision"
          className="flex flex-wrap items-center gap-4 rounded-xl bg-soft-peach px-5 py-4"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-pure-white text-primary">
            <UsersIcon className="size-6" />
          </span>
          <div className="min-w-0 flex-[999_1_18rem]">
            <p className="font-semibold">
              {pending.total} {pending.total === 1 ? "applicant is" : "applicants are"} waiting for your decision
            </p>
            <p className="text-sm text-gray-text">
              {pending.projects
                .map((p) => `${p.title} · ${p.count} ${p.count === 1 ? "applicant" : "applicants"}`)
                .join("  |  ")}
            </p>
          </div>
          <ButtonLink href={pending.href} variant="secondary" className="w-full sm:w-auto">
            Review applicants
          </ButtonLink>
        </section>
      )}

      <section aria-labelledby="picked-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="picked-heading" className="text-2xl font-bold">
              {recommendations.cards.length === 0 || anyMatch ? "Picked for your skills" : "Closing soon"}
            </h2>
            <p className="text-sm text-gray-text">
              {recommendations.cards.length > 0 && !anyMatch
                ? `No open project needs ${mySkillNames.join(", ")} right now, so here are the ones closing first.`
                : `Based on ${mySkillNames.join(", ")}`}{" "}
              ·{" "}
              <Link href="/onboarding/skills" className="font-semibold text-primary hover:text-navy">
                Edit skills
              </Link>
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary hover:text-navy"
          >
            Explore all projects
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>

        {recommendations.error ? (
          <Card role="alert">
            <p className="font-semibold">Couldn&apos;t load recommended projects</p>
            <p className="mt-1 text-sm text-gray-text">Refresh this page to try again.</p>
          </Card>
        ) : recommendations.cards.length === 0 ? (
          <Card className="flex flex-col items-start gap-3">
            <p className="font-semibold">No open projects to recommend yet</p>
            <p className="text-sm text-gray-text">
              New projects will show up here. You can also start one and find teammates yourself.
            </p>
          </Card>
        ) : (
          <ul className="grid grid-cols-1 gap-5 min-[640px]:grid-cols-2 lg:grid-cols-3">
            {recommendations.cards.map((card) => (
              <li key={card.id} className="flex">
                <RecommendedCard project={card} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="apps-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="apps-heading" className="text-2xl font-bold">
              Your applications
            </h2>
            {recent.items.length > 0 && (
              <p className="text-sm text-gray-text">Your most recent applications to other people&apos;s projects</p>
            )}
          </div>
          {recent.items.length > 0 && (
            <Link
              href="/applications"
              className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary hover:text-navy"
            >
              View all applications
              <ArrowRightIcon className="size-4" />
            </Link>
          )}
        </div>

        {recent.error ? (
          <Card role="alert">
            <p className="font-semibold">Couldn&apos;t load your applications</p>
            <p className="mt-1 text-sm text-gray-text">Refresh this page to try again.</p>
          </Card>
        ) : recent.items.length === 0 ? (
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-border bg-pure-white p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-soft-peach text-primary">
              <DocumentIcon className="size-6" />
            </span>
            <div className="min-w-0 flex-[999_1_18rem]">
              <p className="font-semibold">You haven&apos;t applied to any project yet</p>
              <p className="text-sm text-gray-text">
                Pick a project above or browse all open positions. Your applications and their status will show here.
              </p>
            </div>
            <ButtonLink href="/explore" variant="outline" className="w-full sm:w-auto">
              Browse open positions
            </ButtonLink>
          </div>
        ) : (
          <RecentApplications applications={recent.items} />
        )}
      </section>
    </div>
  );
}

/** ใบ PENDING ในโปรเจกต์ที่ผู้ใช้เป็นเจ้าของ รวมตามโปรเจกต์ */
async function loadPendingDecisions(supabase: Supabase, userId: string) {
  const data = await readAll((from, to) => supabase
    .from("applications")
    .select("application_id, project_positions!inner(projects!inner(project_id, title, created_by))")
    .eq("application_status", "PENDING")
    .eq("project_positions.projects.created_by", userId)
    .order("application_id")
    .range(from, to)).catch(() => []);

  const byProject = new Map<string, { id: string; title: string; count: number }>();
  for (const row of data ?? []) {
    const project = row.project_positions.projects;
    const entry = byProject.get(project.project_id) ?? { id: project.project_id, title: project.title, count: 0 };
    entry.count += 1;
    byProject.set(project.project_id, entry);
  }
  const projects = [...byProject.values()].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
  const total = projects.reduce((sum, p) => sum + p.count, 0);
  const href = projects.length === 1 ? `/projects/${projects[0].id}/manage` : "/my-projects";
  return { projects, total, href };
}

/** ใบสมัครล่าสุดไปยังโปรเจกต์ของคนอื่น (ไม่รวมใบ ACCEPTED อัตโนมัติของเจ้าของ และใบที่ยกเลิกเอง) */
async function loadRecentApplications(supabase: Supabase, userId: string) {
  const { data, error } = await supabase
    .from("applications")
    .select(`
      application_id, application_status, applied_at, accepted_at, rejection_feedback,
      project_positions!inner(positions(position_name), projects!inner(project_id, title, image_url, created_by))
    `)
    .eq("user_id", userId)
    .neq("project_positions.projects.created_by", userId)
    .neq("application_status", "CANCELLED")
    .order("applied_at", { ascending: false })
    .order("application_id", { ascending: false })
    .limit(RECENT_APPLICATIONS);

  const items: RecentApplication[] = (data ?? []).map((a) => {
    const project = a.project_positions.projects;
    const when =
      a.application_status === "ACCEPTED" && a.accepted_at
        ? `Accepted ${timeAgo(a.accepted_at)}`
        : `Applied ${timeAgo(a.applied_at)}`;
    return {
      id: a.application_id,
      projectId: project.project_id,
      title: project.title,
      imageUrl: project.image_url,
      position: a.project_positions.positions?.position_name ?? "",
      status: a.application_status,
      when,
      feedback: a.rejection_feedback,
    };
  });
  return { items, error: Boolean(error) };
}

/** โปรเจกต์แนะนำตามกฎใน docs/home-page.md */
async function loadRecommendations(supabase: Supabase, userId: string, skillNameById: Map<string, string>) {
  const root = await Promise.all([
    readAll((from, to) => supabase
      .from("project_summaries")
      .select("project_id, title, description, image_url, type_name, deadline, max_members, created_by")
      .eq("project_status", "OPEN")
      .eq("is_past_deadline", false)
      .order("project_id")
      .range(from, to)),
    readAll((from, to) => supabase
      .from("applications")
      .select("project_id")
      .eq("user_id", userId)
      .in("application_status", ["PENDING", "ACCEPTED", "REJECTED"])
      .order("application_id")
      .range(from, to)),
  ]).catch(() => null);
  if (!root) return { cards: [] as RecommendedCardData[], error: true };
  const [projects, myApplications] = root;

  // ตัดออก: เป็นเจ้าของหรือสมาชิก (ACCEPTED), สมัครอยู่ (PENDING), เคยถูกปฏิเสธ (REJECTED)
  const excluded = new Set((myApplications ?? []).map((a) => a.project_id));
  const rows = (projects ?? []).filter(
    (p): p is typeof p & { project_id: string; title: string } =>
      Boolean(p.project_id && p.title) && p.created_by !== userId && !excluded.has(p.project_id!),
  );
  const ids = rows.map((p) => p.project_id);

  const related = await Promise.all([
    readRelated(ids, (batch, from, to) =>
      supabase
        .from("position_availability")
        .select("project_position_id, project_id, position_name, position_status, remaining_count, accepted_count")
        .in("project_id", batch)
        .order("project_position_id")
        .range(from, to),
    ),
    readRelated(ids, (batch, from, to) =>
      supabase
        .from("project_positions")
        .select("project_position_id, project_position_skills(skill_id)")
        .in("project_id", batch)
        .order("project_position_id")
        .range(from, to),
    ),
  ]).catch(() => null);
  if (!related) return { cards: [] as RecommendedCardData[], error: true };
  const [availability, positionSkills] = related;

  const skillsByPosition = new Map(
    positionSkills.map((pp) => [pp.project_position_id, pp.project_position_skills.map((s) => s.skill_id)]),
  );
  const extras = new Map<string, { accepted: number; open: { name: string; skillIds: string[] }[] }>();
  for (const a of availability) {
    if (!a.project_id) continue;
    const e = extras.get(a.project_id) ?? { accepted: 0, open: [] };
    e.accepted += a.accepted_count ?? 0;
    if (isOpenPosition(a) && a.position_name && a.project_position_id) {
      e.open.push({ name: a.position_name, skillIds: skillsByPosition.get(a.project_position_id) ?? [] });
    }
    extras.set(a.project_id, e);
  }

  type Candidate = RecommendCandidate & { row: (typeof rows)[number]; accepted: number };
  const candidates: Candidate[] = rows.map((row) => {
    const e = extras.get(row.project_id);
    return {
      id: row.project_id,
      typeName: row.type_name ?? "",
      deadline: row.deadline,
      openPositions: (e?.open ?? []).sort((a, b) => a.name.localeCompare(b.name)),
      row,
      accepted: e?.accepted ?? 0,
    };
  });

  const picked = recommendProjects(candidates, [...skillNameById.keys()]);

  const ownerIds = [...new Set(picked.flatMap((r) => (r.project.row.created_by ? [r.project.row.created_by] : [])))];
  const { data: owners } = ownerIds.length
    ? await supabase.from("public_profiles").select("user_id, first_name, last_name").in("user_id", ownerIds)
    : { data: [] };
  const ownerById = new Map((owners ?? []).map((o) => [o.user_id, fullName(o)]));

  const today = bangkokToday();
  const cards: RecommendedCardData[] = picked.map(({ project, matchedSkillIds }) => ({
    id: project.id,
    title: project.row.title,
    description: project.row.description,
    imageUrl: project.row.image_url,
    ownerName: (project.row.created_by && ownerById.get(project.row.created_by)) || "",
    typeName: project.typeName,
    closes: closesLabel(project.deadline, today),
    closesSoon: project.deadline !== null && daysUntil(project.deadline, today) <= CLOSES_SOON_DAYS,
    acceptedCount: project.accepted,
    maxMembers: project.row.max_members ?? 0,
    openPositions: project.openPositions.map((p) => p.name),
    matchedSkills: matchedSkillIds.map((id) => skillNameById.get(id) ?? "").filter(Boolean),
  }));

  return { cards, error: false };
}
