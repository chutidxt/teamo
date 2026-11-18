"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { SkillsInput, type SelectedSkill } from "@/components/ui/skills-input";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import type { Row, SkillLevel } from "@/types/app";
import { saveSkills, type FormState } from "../actions";

export function SkillsForm({ skills, current }: { skills: Row<"skills">[]; current: Record<string, string> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSkills, {});
  const [selected, setSelected] = useState<SelectedSkill[]>(
    Object.entries(current).map(([skillId, level]) => ({ skillId, level: level as SkillLevel })),
  );
  // มีค่าค้างในช่อง Skill/Level ที่ยังไม่ได้กด Add
  const [draft, setDraft] = useState(false);

  // เตือนก่อนออกจากหน้าเมื่อเลือก Skill ไปแล้วแต่ยังไม่ได้บันทึก (แบบเดียวกับ create project)
  const dirty =
    draft ||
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

  return (
    <form action={action} onSubmit={releaseGuard} className="flex flex-col gap-5">
      <FormError message={state.error} />

      <SkillsInput
        skills={skills}
        selected={selected}
        onSelectedChange={setSelected}
        onDraftChange={setDraft}
        listLabel="Selected skills"
      />

      <Button type="submit" disabled={pending || selected.length === 0}>
        {pending ? "Saving..." : "Get Started"}
      </Button>
      {leaveDialog}
    </form>
  );
}
