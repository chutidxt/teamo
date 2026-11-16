"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { FormError, Select } from "@/components/ui/field";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import { SKILL_LEVELS, type Row, type SkillLevel } from "@/types/app";
import { saveSkills, type FormState } from "../actions";

type Selected = { skillId: string; level: SkillLevel };

export function SkillsForm({ skills, current }: { skills: Row<"skills">[]; current: Record<string, string> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSkills, {});
  const [selected, setSelected] = useState<Selected[]>(
    Object.entries(current).map(([skillId, level]) => ({ skillId, level: level as SkillLevel })),
  );
  const [skillId, setSkillId] = useState("");
  const [level, setLevel] = useState<SkillLevel | "">("");

  // เตือนก่อนออกจากหน้าเมื่อเลือก Skill ไปแล้วแต่ยังไม่ได้บันทึก (แบบเดียวกับ create project)
  const dirty =
    Boolean(skillId || level) ||
    selected.length !== Object.keys(current).length ||
    selected.some((x) => current[x.skillId] !== x.level);
  const { dialog: leaveDialog, releaseGuard, rearmGuard } = useLeaveGuard({
    dirty,
    href: "/onboarding/skills",
    title: "Leave skill setup?",
    description: "The skills you picked won't be saved.",
    confirmLabel: "Leave",
    cancelLabel: "Keep editing",
  });
  useEffect(() => {
    if (state.error) rearmGuard();
  }, [state, rearmGuard]);

  const nameOf = (id: string) => skills.find((s) => s.skill_id === id)?.skill_name ?? "";
  const available = useMemo(
    () =>
      skills
        .filter((s) => !selected.some((x) => x.skillId === s.skill_id))
        .map((s) => ({ value: s.skill_id, label: s.skill_name })),
    [skills, selected],
  );

  function add() {
    if (!skillId || !level) return;
    setSelected([...selected, { skillId, level }]);
    setSkillId("");
    setLevel("");
  }

  function remove(id: string) {
    setSelected(selected.filter((x) => x.skillId !== id));
  }

  return (
    <form action={action} onSubmit={releaseGuard} className="flex flex-col gap-5">
      <FormError message={state.error} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="skill" className="text-sm font-semibold">
            Skill
          </label>
          <Combobox
            id="skill"
            options={available}
            value={skillId}
            onValueChange={setSkillId}
            placeholder="Search skills"
            emptyMessage="No matching skills"
            className="min-h-12 rounded-xl"
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:w-44">
          <label htmlFor="level" className="text-sm font-semibold">
            Level
          </label>
          <Select id="level" value={level} onChange={(e) => setLevel(e.target.value as SkillLevel)}>
            <option value="">Select level</option>
            {SKILL_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Select>
        </div>
        <Button type="button" variant="secondary" onClick={add} disabled={!skillId || !level}>
          Add
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">Selected skills</p>
        {selected.length === 0 ? (
          <p className="rounded-xl border border-dashed border-light-orange bg-soft-peach px-4 py-3 text-sm text-navy">
            No skills yet. Add your first one above.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {selected.map((x) => (
              <li key={x.skillId} className="flex items-center gap-2 rounded-full border border-light-orange bg-soft-peach py-1 pl-4 pr-2 text-sm font-semibold text-navy">
                {nameOf(x.skillId)} • {x.level}
                <button
                  type="button"
                  onClick={() => remove(x.skillId)}
                  aria-label={`Remove ${nameOf(x.skillId)}`}
                  className="flex size-6 items-center justify-center rounded-full hover:bg-pure-white focus-visible:outline-2 focus-visible:outline-primary"
                >
                  ✕
                </button>
                <input type="hidden" name={`skill:${x.skillId}`} value={x.level} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button type="submit" disabled={pending || selected.length === 0}>
        {pending ? "Saving..." : "Get Started"}
      </Button>
      {leaveDialog}
    </form>
  );
}
