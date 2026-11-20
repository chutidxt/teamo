import { ButtonLink } from "@/components/ui/button";
import { FolderSearchIcon, PlusIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/state";
import { Pagination } from "@/components/ui/pagination";
import { ProjectCard, type ProjectCardData } from "@/components/projects/project-card";
import { ClosedToggle, ProjectFilters, SortSelect, type FilterValues } from "@/components/projects/project-filters";
import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/validation";
import { readAll, readRelated } from "@/lib/supabase/read-related";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 12;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const sp = await searchParams;
  const sort = first(sp.sort) === "deadline" ? "deadline" : "latest";
  const closed = first(sp.closed) === "1";
  const filters: FilterValues = {
    closed,
    q: first(sp.q).trim(),
    type: isUuid(first(sp.type)) ? first(sp.type) : "",
    position: first(sp.position),
    skill: first(sp.skill),
    sort,
  };

  const supabase = await createClient();
  const userId = await getCurrentUserId();
  const { data: mySkills, error: mySkillsError } = userId
    ? await supabase.from("user_skills").select("skill_id").eq("user_id", userId)
    : { data: [], error: null };
  if (mySkillsError) throw new Error("Could not load your skills.");
  const mySkillIds = (mySkills ?? []).map((s) => s.skill_id);

  let projectQuery = supabase.from("project_summaries").select("*");
  projectQuery = closed
    ? projectQuery.in("project_status", ["OPEN", "CLOSED"])
    : projectQuery.eq("project_status", "OPEN").eq("is_past_deadline", false);
  if (filters.type) projectQuery = projectQuery.eq("project_type_id", filters.type);
  projectQuery =
    sort === "deadline"
      ? projectQuery.order("deadline", { ascending: true, nullsFirst: false })
      : projectQuery.order("created_at", { ascending: false });
  projectQuery = projectQuery.order("project_id");

  const [{ data: projects, error }, { data: types, error: typesError }, { data: positions, error: positionsError }, { data: skills, error: skillsError }] = await Promise.all([
    readAll((from, to) => projectQuery.range(from, to))
      .then((data) => ({ data, error: false }), () => ({ data: [], error: true })),
    supabase.from("project_types").select("*").order("type_name"),
    supabase.from("positions").select("*").order("category").order("position_name"),
    supabase.from("skills").select("*").order("category").order("skill_name"),
  ]);
  if (typesError || positionsError || skillsError) throw new Error("Could not load the filter options.");

  const candidateIds = (projects ?? []).map((p) => p.project_id).filter((id): id is string => Boolean(id));
  const [projectPositions, availability] = await Promise.all([
    readRelated(candidateIds, (batch, from, to) => supabase.from("project_positions")
      .select("project_id, position_id, project_position_skills(skill_id, skills(skill_name))")
      .in("project_id", batch).order("project_position_id").range(from, to)),
    readRelated(candidateIds, (batch, from, to) => supabase.from("position_availability")
      .select("project_id, position_id, position_name, accepted_count, remaining_count, position_status")
      .in("project_id", batch).order("project_position_id").range(from, to)),
  ]);
  const unfilled = new Set(availability.filter((a) => (a.remaining_count ?? 0) > 0).map((a) => a.project_id));
  const withPositions = new Set(availability.map((a) => a.project_id));
  const isFilled = (projectId: string | null) => Boolean(projectId && withPositions.has(projectId) && !unfilled.has(projectId));
  const isLive = (p: { project_id: string | null; project_status: string | null; is_past_deadline: boolean | null }) =>
    p.project_status === "OPEN" && !p.is_past_deadline && !isFilled(p.project_id);
  const projectRows = closed
    ? [...(projects ?? []).filter(isLive), ...(projects ?? []).filter((p) => !isLive(p))]
    : (projects ?? []).filter(isLive);
  const ids = projectRows.map((p) => p.project_id).filter((id): id is string => Boolean(id));
  const counts = await readRelated(ids, (batch, from, to) => supabase.from("project_applicant_counts")
    .select("project_id, applicant_count").in("project_id", batch).order("project_id").range(from, to));
  const applicantById = new Map(counts.map((c) => [c.project_id, c.applicant_count ?? 0]));

  type Extra = {
    positionIds: Set<string>;
    positionNames: Set<string>;
    skillIds: Set<string>;
    skillNames: Set<string>;
    accepted: number;
    open: number;
  };
  const extras = new Map<string, Extra>();
  const extraOf = (projectId: string) => {
    let e = extras.get(projectId);
    if (!e) {
      e = { positionIds: new Set(), positionNames: new Set(), skillIds: new Set(), skillNames: new Set(), accepted: 0, open: 0 };
      extras.set(projectId, e);
    }
    return e;
  };
  const liveProjects = new Set(projectRows.filter(isLive).map((p) => p.project_id));
  const recruitingPositions = new Set(availability.filter((a) => a.position_status === "OPEN" && (a.remaining_count ?? 0) > 0)
    .map((a) => a.project_id + ":" + a.position_id));
  const showPosition = (projectId: string, positionId: string) =>
    !liveProjects.has(projectId) || recruitingPositions.has(projectId + ":" + positionId);
  for (const pp of projectPositions) {
    if (!showPosition(pp.project_id, pp.position_id)) continue;
    const e = extraOf(pp.project_id);
    e.positionIds.add(pp.position_id);
    for (const s of pp.project_position_skills) {
      e.skillIds.add(s.skill_id);
      if (s.skills) e.skillNames.add(s.skills.skill_name);
    }
  }
  for (const a of availability ?? []) {
    if (!a.project_id) continue;
    const e = extraOf(a.project_id);
    if (a.position_name && a.position_id && showPosition(a.project_id, a.position_id)) e.positionNames.add(a.position_name);
    e.accepted += a.accepted_count ?? 0;
    if (a.position_status === "OPEN") e.open += a.remaining_count ?? 0;
  }

  const needle = filters.q.toLowerCase();
  const cards: ProjectCardData[] = [];
  for (const p of projectRows) {
    if (!p.project_id || !p.title) continue;
    const e = extras.get(p.project_id);
    if (filters.position && !e?.positionIds.has(filters.position)) continue;
    if (filters.skill && !e?.skillIds.has(filters.skill)) continue;
    if (needle) {
      const haystack = [p.title, p.description ?? "", ...(e?.skillNames ?? []), ...(e?.positionNames ?? [])];
      if (!haystack.some((t) => t.toLowerCase().includes(needle))) continue;
    }

    cards.push({
      id: p.project_id,
      title: p.title,
      description: p.description,
      imageUrl: p.image_url,
      typeName: p.type_name ?? "",
      status: p.project_status ?? "OPEN",
      isPastDeadline: Boolean(p.is_past_deadline),
      allFilled: isFilled(p.project_id),
      deadline: p.deadline,
      acceptedCount: e?.accepted ?? 0,
      maxMembers: p.max_members ?? 0,
      applicantCount: applicantById.get(p.project_id) ?? 0,
      positions: [...(e?.positionNames ?? [])].sort(),
      skills: [...(e?.skillNames ?? [])].sort(),
      openSeats: e?.open ?? 0,
    });
  }

  const hasFilter = Boolean(filters.q || filters.type || filters.position || filters.skill);
  const totalPages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
  const requested = Number.parseInt(first(sp.page), 10);
  const page = Math.min(Math.max(Number.isFinite(requested) ? requested : 1, 1), totalPages);
  const pageCards = cards.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const noProjectsAtAll = !error && projectRows.length === 0 && !hasFilter;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Explore</p>
        <h1 className="text-4xl font-bold">Explore Projects</h1>
        <p className="mt-2 text-gray-text">Find projects and teammates to build something together.</p>
      </header>

      <ProjectFilters
        values={filters}
        types={(types ?? []).map((t) => ({ value: t.project_type_id, label: t.type_name }))}
        positions={(positions ?? []).map((p) => ({ value: p.position_id, label: p.position_name, group: p.category }))}
        skills={(skills ?? []).map((s) => ({ value: s.skill_id, label: s.skill_name, group: s.category }))}
        mySkillIds={mySkillIds}
      />

      <section aria-labelledby="projects-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="projects-heading" className="text-3xl font-bold">
              Projects
            </h2>
            {!error && (
              <p role="status" className="text-lg font-semibold">
                <span className="text-primary">{cards.length}</span> {cards.length === 1 ? "project" : "projects"} found
              </p>
            )}
          </div>
          <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 sm:w-auto sm:gap-x-4">
            <ClosedToggle key={String(closed)} checked={closed} />
            <div className="ml-auto">
              <SortSelect value={sort} />
            </div>
          </div>
        </div>

        {error ? (
          <EmptyState
            icon={<FolderSearchIcon />}
            title="Couldn't load projects"
            description="Something went wrong on our side. Please try again in a moment."
            action={
              <ButtonLink href="/explore" variant="primary">
                Try again
              </ButtonLink>
            }
          />
        ) : cards.length === 0 ? (
          <EmptyState
            icon={<FolderSearchIcon />}
            title={noProjectsAtAll ? "No projects yet" : "No projects match your filters"}
            description={
              noProjectsAtAll
                ? "Open projects will show up here as soon as someone creates one."
                : "Try a different keyword or clear the filters to see every open project."
            }
            action={
              noProjectsAtAll ? (
                <ButtonLink href="/projects/new?from=explore" variant="primary">
                  <PlusIcon className="size-5" />
                  Create project
                </ButtonLink>
              ) : (
                <ButtonLink href="/explore" variant="primary">
                  Reset filters
                </ButtonLink>
              )
            }
          />
        ) : (
          <>
            <ul className="grid grid-cols-1 gap-5 min-[640px]:grid-cols-2 min-[640px]:gap-6 lg:grid-cols-3">
              {pageCards.map((c) => (
                <li key={c.id} className="flex">
                  <ProjectCard project={c} />
                </li>
              ))}
            </ul>
            <Pagination
              page={page}
              totalPages={totalPages}
              basePath="/explore"
              label="Project pages"
              params={{
                q: filters.q,
                type: filters.type,
                position: filters.position,
                skill: filters.skill,
                sort: sort === "latest" ? undefined : sort,
                closed: closed ? "1" : undefined,
              }}
            />
          </>
        )}
      </section>
    </div>
  );
}
