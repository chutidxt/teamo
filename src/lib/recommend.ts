/**
 * กฎ "Picked for your skills" ของหน้า Home (ดู docs/home-page.md)
 * เป็นฟังก์ชันล้วน ไม่แตะฐานข้อมูล ทดสอบด้วย `npm run test:home`
 */

export type RecommendPosition = {
  name: string;
  skillIds: readonly string[];
};

export type RecommendCandidate = {
  id: string;
  typeName: string;
  /** วันปิดรับ `YYYY-MM-DD` หรือ null ถ้าไม่มี deadline */
  deadline: string | null;
  /** เฉพาะตำแหน่งที่ยังรับคน (`isOpenPosition`) */
  openPositions: readonly RecommendPosition[];
};

export type Recommendation<T extends RecommendCandidate> = {
  project: T;
  score: number;
  matchedSkillIds: string[];
};

export const RECOMMEND_LIMIT = 3;

function scoreOf(project: RecommendCandidate, mySkills: ReadonlySet<string>) {
  const matched = new Set<string>();
  for (const position of project.openPositions) {
    for (const skillId of position.skillIds) {
      if (mySkills.has(skillId)) matched.add(skillId);
    }
  }
  return [...matched];
}

/** คะแนนมากก่อน → deadline ใกล้กว่าก่อน (ไม่มี deadline ไว้ท้าย) → id เพื่อให้ผลคงที่ */
function compare<T extends RecommendCandidate>(a: Recommendation<T>, b: Recommendation<T>) {
  if (a.score !== b.score) return b.score - a.score;
  const da = a.project.deadline;
  const db = b.project.deadline;
  if (da !== db) {
    if (da === null) return 1;
    if (db === null) return -1;
    return da < db ? -1 : 1;
  }
  return a.project.id < b.project.id ? -1 : a.project.id > b.project.id ? 1 : 0;
}

/**
 * เลือกโปรเจกต์แนะนำสูงสุด `limit` อัน
 * ผู้เรียกต้องตัดโปรเจกต์ที่ไม่เข้าเงื่อนไขออกก่อน (เป็นเจ้าของ/สมาชิก, สมัครแล้ว,
 * เคยถูกปฏิเสธ, ปิดรับแล้ว, ไม่มีตำแหน่งว่าง)
 */
export function recommendProjects<T extends RecommendCandidate>(
  candidates: readonly T[],
  mySkillIds: readonly string[],
  limit = RECOMMEND_LIMIT,
): Recommendation<T>[] {
  const mine = new Set(mySkillIds);
  const ranked = candidates
    .filter((p) => p.openPositions.length > 0)
    .map((project) => {
      const matchedSkillIds = scoreOf(project, mine);
      return { project, score: matchedSkillIds.length, matchedSkillIds };
    })
    .sort(compare);

  // ประเภทละ 1 อัน: อันดับดีที่สุดของแต่ละประเภทที่คะแนน ≥ 1
  // ถ้ามีประเภทมากกว่า limit ให้เอาประเภทที่อันดับดีที่สุดก่อน
  const bestPerType = new Map<string, Recommendation<T>>();
  for (const item of ranked) {
    if (item.score < 1) break;
    if (!bestPerType.has(item.project.typeName)) bestPerType.set(item.project.typeName, item);
  }
  const picked = new Set([...bestPerType.values()].slice(0, limit));

  // เติมตามอันดับ: คะแนน ≥ 1 ที่เหลือก่อน แล้วจึงอันที่ deadline ใกล้สุด
  for (const item of ranked) {
    if (picked.size >= limit) break;
    picked.add(item);
  }

  return ranked.filter((item) => picked.has(item));
}
