"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { ListSelect } from "@/components/ui/list-select";
import { cn } from "@/lib/cn";
import { SKILL_LEVELS, type Row, type SkillLevel } from "@/types/app";

export type SelectedSkill = { skillId: string; level: SkillLevel };

type Props = {
  /** Skill ทั้งหมดที่เลือกได้ */
  skills: Row<"skills">[];
  selected: SelectedSkill[];
  onSelectedChange: (selected: SelectedSkill[]) => void;
  /** เรียกเมื่อช่อง Skill/Level มีค่าค้างที่ยังไม่ได้กด Add (ใช้กับ leave guard) */
  onDraftChange?: (hasDraft: boolean) => void;
  /** หัวข้อเหนือรายการที่เลือกแล้ว เช่น "Selected skills" */
  listLabel?: string;
  /** ใช้เมื่อมีหัวข้อ "Skills" ครอบอยู่แล้ว: ป้าย Skill/Level จะเล็กและจางลง */
  sublabels?: boolean;
  /** ห้ามลบ Skill อันสุดท้าย (หน้าแก้โปรไฟล์: ต้องเหลืออย่างน้อย 1 อัน) */
  keepOne?: boolean;
};

/**
 * เลือก Skill พร้อมระดับ แล้วแสดงเป็น chip ที่ลบได้
 * ค่าที่เลือกส่งไปกับฟอร์มเป็น hidden input ชื่อ `skill:<skill_id>` (อ่านด้วย readSkills ใน @/lib/skill-form-data)
 */
export function SkillsInput({ skills, selected, onSelectedChange, onDraftChange, listLabel, sublabels = false, keepOne = false }: Props) {
  const [skillId, setSkillId] = useState("");
  const [level, setLevel] = useState<SkillLevel | "">("");

  const nameOf = (id: string) => skills.find((s) => s.skill_id === id)?.skill_name ?? "";
  const available = useMemo(
    () =>
      skills
        .filter((s) => !selected.some((x) => x.skillId === s.skill_id))
        .map((s) => ({ value: s.skill_id, label: s.skill_name, group: s.category })),
    [skills, selected],
  );

  function setDraft(nextSkillId: string, nextLevel: SkillLevel | "") {
    setSkillId(nextSkillId);
    setLevel(nextLevel);
    onDraftChange?.(Boolean(nextSkillId || nextLevel));
  }

  function add() {
    if (!skillId || !level) return;
    onSelectedChange([...selected, { skillId, level }]);
    setDraft("", "");
  }

  const locked = keepOne && selected.length === 1;

  function remove(id: string) {
    if (locked) return;
    onSelectedChange(selected.filter((x) => x.skillId !== id));
  }

  const labelClass = sublabels ? "text-xs font-semibold text-gray-text" : "text-sm font-semibold";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="skill" className={labelClass}>
            Skill
          </label>
          <Combobox
            id="skill"
            options={available}
            value={skillId}
            onValueChange={(v) => setDraft(v, level)}
            placeholder="Search skills"
            emptyMessage="No matching skills"
            className="min-h-12 rounded-xl"
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:w-44">
          <label htmlFor="level" className={labelClass}>
            Level
          </label>
          <ListSelect
            id="level"
            className="min-h-12 rounded-xl"
            placeholder="Select level"
            value={level}
            onValueChange={(value) => setDraft(skillId, value as SkillLevel | "")}
            options={SKILL_LEVELS.map((l) => ({ value: l, label: l }))}
          />
        </div>
        <Button type="button" variant="secondary" onClick={add} disabled={!skillId || !level}>
          Add
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {listLabel ? <p className="text-sm font-semibold">{listLabel}</p> : null}
        {selected.length === 0 ? (
          <p className="rounded-xl border border-dashed border-light-orange bg-soft-peach px-4 py-3 text-sm text-navy">
            No skills yet. Add your first one above.
          </p>
        ) : (
          <ul aria-label={listLabel ?? "Selected skills"} className="flex flex-wrap gap-2">
            {selected.map((x) => (
              <li
                key={x.skillId}
                className="flex items-center gap-2 rounded-full border border-light-orange bg-soft-peach py-1 pl-4 pr-2 text-sm font-semibold text-navy"
              >
                {nameOf(x.skillId)} • {x.level}
                <button
                  type="button"
                  onClick={() => remove(x.skillId)}
                  disabled={locked}
                  title={locked ? "Add another skill before removing this one" : undefined}
                  aria-label={`Remove ${nameOf(x.skillId)}`}
                  className={cn(
                    "relative flex size-6 items-center justify-center rounded-full after:absolute after:-inset-2.5 after:content-[''] focus-visible:outline-2 focus-visible:outline-primary",
                    locked ? "cursor-not-allowed opacity-40" : "hover:bg-pure-white",
                  )}
                >
                  ✕
                </button>
                <input type="hidden" name={`skill:${x.skillId}`} value={x.level} />
              </li>
            ))}
          </ul>
        )}
        {locked ? (
          <p className="text-xs text-gray-text">You need at least one skill. To replace this one, add another first.</p>
        ) : null}
      </div>
    </div>
  );
}
