import type { Database } from "./database";

type Public = Database["public"];

export type Row<T extends keyof Public["Tables"]> = Public["Tables"][T]["Row"];
export type ViewRow<T extends keyof Public["Views"]> = Public["Views"][T]["Row"];

//ค่าสถานะ
export type ProjectStatus = "OPEN" | "CLOSED" | "COMPLETED" | "CANCELLED";
export type PositionStatus = "OPEN" | "FILLED" | "CLOSED";
export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";
export type SkillLevel = "Beginner" | "Intermediate" | "Advanced";

export const SKILL_LEVELS: SkillLevel[] = ["Beginner", "Intermediate", "Advanced"];
