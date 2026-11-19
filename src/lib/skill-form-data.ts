import { SKILL_LEVELS, type SkillLevel } from "@/types/app";

export type SkillInput = { skill_id: string; skill_level: string };

/**
 * อ่าน Skill ที่ส่งมากับฟอร์มจาก SkillsInput (ช่องชื่อ `skill:<skill_id>` ค่าเป็นระดับ)
 * ได้รูปแบบเดียวกับที่ RPC set_my_skills รับ
 */
export function readSkills(formData: FormData): SkillInput[] {
  return [...formData.entries()]
    .filter(([key, value]) => key.startsWith("skill:") && SKILL_LEVELS.includes(value as SkillLevel))
    .map(([key, value]) => ({ skill_id: key.slice("skill:".length), skill_level: String(value) }));
}
