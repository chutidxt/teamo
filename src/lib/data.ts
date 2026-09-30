import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/env";

export function requestTime() {
  return Date.now();
}

export type BrowseFilters = {
  q?: string;
  type?: string;
  status?: string;
  role?: string;
  skill?: string;
  deadline?: string;
  page?: string;
};
const projectSelect =
  "*, project_types(*), project_positions(*, positions(*), project_position_skills(*, skills(*)))" as const;
export const references = cache(async () => {
  const db = await createClient();
  const [departments, types, positions, skills] = await Promise.all([
    db.from("departments").select("*").order("department_name"),
    db.from("project_types").select("*").order("type_name"),
    db.from("positions").select("*").order("position_name"),
    db.from("skills").select("*").order("skill_name"),
  ]);
  if ([departments, types, positions, skills].some((r) => r.error))
    throw new Error("โหลดข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง");
  return {
    departments: departments.data!,
    types: types.data!,
    positions: positions.data!,
    skills: skills.data!,
  };
});
export async function browseProjects(filters: BrowseFilters = {}) {
  if (!isConfigured()) return { projects: [], count: 0, page: 1 };
  const db = await createClient();
  const parsedPage = Number(filters.page);
  const page =
    Number.isSafeInteger(parsedPage) && parsedPage > 0
      ? Math.min(parsedPage, 10000)
      : 1;
  let query = db.from("projects").select(projectSelect, { count: "exact" });
  if (filters.q)
    query = query.ilike(
      "title",
      `%${filters.q.replace(/[%_\\]/g, "").slice(0, 120)}%`,
    );
  if (filters.type) query = query.eq("project_type_id", filters.type);
  if (
    filters.status &&
    ["DRAFT", "OPEN", "FULL", "CLOSED", "COMPLETED", "CANCELLED"].includes(
      filters.status,
    )
  )
    query = query.eq("project_status", filters.status as "OPEN");
  if (filters.deadline && /^\d{4}-\d{2}-\d{2}$/.test(filters.deadline))
    query = query.lte("deadline", `${filters.deadline}T23:59:59+07:00`);
  if (filters.role || filters.skill) {
    let positions = db
      .from("project_positions")
      .select("project_id,project_position_id");
    if (filters.role) positions = positions.eq("position_id", filters.role);
    if (filters.skill) {
      const { data, error } = await db
        .from("project_position_skills")
        .select("project_position_id")
        .eq("skill_id", filters.skill);
      if (error) throw new Error("ค้นหา Skill ไม่สำเร็จ");
      positions = positions.in(
        "project_position_id",
        (data ?? []).map((v) => v.project_position_id),
      );
    }
    const { data, error } = await positions;
    if (error) throw new Error("ค้นหาตำแหน่งไม่สำเร็จ");
    query = query.in("project_id", [
      ...new Set((data ?? []).map((v) => v.project_id)),
    ]);
  }
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range((page - 1) * 12, page * 12 - 1);
  if (error) throw new Error("ค้นหาโปรเจกต์ไม่สำเร็จ กรุณาลองอีกครั้ง");
  return { projects: data ?? [], count: count ?? 0, page };
}
export type Project = Awaited<
  ReturnType<typeof browseProjects>
>["projects"][number];
export async function getProject(id: string) {
  const db = await createClient();
  const { data, error } = await db
    .from("projects")
    .select(projectSelect)
    .eq("project_id", id)
    .maybeSingle();
  if (error) throw new Error("โหลดโปรเจกต์ไม่สำเร็จ");
  return data;
}
export const counts = cache(async () => {
  if (!isConfigured()) return new Map<string, number>();
  const db = await createClient();
  const { data, error } = await db.rpc("position_counts");
  if (error) throw new Error("โหลดจำนวนสมาชิกไม่สำเร็จ");
  return new Map(
    (data ?? []).map((r) => [r.project_position_id, r.accepted_count]),
  );
});
export async function applications(userId?: string, projectId?: string) {
  const db = await createClient();
  let query = db
    .from("applications")
    .select(
      "*, users(*, departments(*), user_skills(*, skills(*))), project_positions!inner(*, positions(*), projects!inner(*))",
    )
    .order("applied_at", { ascending: false });
  if (userId) query = query.eq("user_id", userId);
  if (projectId) query = query.eq("project_positions.project_id", projectId);
  const { data, error } = await query;
  if (error) throw new Error("โหลดใบสมัครไม่สำเร็จ");
  return data ?? [];
}
