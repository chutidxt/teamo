"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { SkillsInput, type SelectedSkill } from "@/components/ui/skills-input";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import type { Row, SkillLevel } from "@/types/app";
import { leaveOnboarding, saveSkills, type FormState } from "../actions";

export function SkillsForm({ skills, current }: { skills: Row<"skills">[]; current: Record<string, string> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSkills, {});
  const [leaving, setLeaving] = useState(false);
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
  const { requestLeave, dialog: leaveDialog, releaseGuard, rearmGuard } = useLeaveGuard({
    dirty,
    href: "/login",
    onLeave: () => {
      setLeaving(true);
      startTransition(() => leaveOnboarding());
    },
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

      <Button type="submit" disabled={pending || leaving || selected.length === 0}>
        {pending ? "Saving..." : "Get Started"}
      </Button>
      <button
        type="button"
        onClick={requestLeave}
        disabled={pending || leaving}
        className="self-center text-sm text-gray-text underline hover:text-navy disabled:opacity-50"
      >
        {leaving ? "Returning to log in..." : "Back to log in"}
      </button>
      {leaveDialog}
    </form>
  );
}
