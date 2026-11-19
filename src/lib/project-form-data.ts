import { MIN_SEATS_FOR_OWNER_SKILLS } from "@/lib/project-validation";
import { isUuid } from "@/lib/validation";

export const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
export const optional = (formData: FormData, key: string) => text(formData, key) || undefined;

export type Position = { position_id: string; required_count: number; skill_ids: string[] };

export function parsePositions(raw: string): Position[] | null {
  try {
    const list: unknown = JSON.parse(raw || "[]");
    if (!Array.isArray(list)) return null;
    const positions: Position[] = [];
    for (const item of list) {
      const { position_id, required_count, skill_ids } = item ?? {};
      if (typeof position_id !== "string" || !isUuid(position_id)) return null;
      if (!Number.isInteger(required_count) || required_count < 1) return null;
      if (!Array.isArray(skill_ids) || !skill_ids.every((id) => typeof id === "string" && isUuid(id))) return null;
      positions.push({ position_id, required_count, skill_ids: [...new Set(skill_ids as string[])] });
    }
    return new Set(positions.map((p) => p.position_id)).size === positions.length ? positions : null;
  } catch {
    return null;
  }
}

export function withoutOwnerSkills(positions: Position[], ownerPositionId: string): Position[] {
  return positions.map((position) =>
    position.position_id === ownerPositionId && position.required_count < MIN_SEATS_FOR_OWNER_SKILLS ? { ...position, skill_ids: [] } : position,
  );
}
