"use client";

import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { SkillsInput, type SelectedSkill } from "@/components/ui/skills-input";
import type { Row, SkillLevel } from "@/types/app";
import { leaveOnboarding, saveSkills, type FormState } from "../actions";

export function SkillsForm({ skills, current }: { skills: Row<"skills">[]; current: Record<string, string> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSkills, {});
  const [leaving, setLeaving] = useState(false);
  const [selected, setSelected] = useState<SelectedSkill[]>(
    Object.entries(current).map(([skillId, level]) => ({ skillId, level: level as SkillLevel })),
  );

  // ออกจาก onboarding: ออกจากระบบแล้วกลับหน้า Log in (หน้า auth ไม่มี leave guard)
  function leave() {
    setLeaving(true);
    startTransition(() => leaveOnboarding());
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <FormError message={state.error} />

      <SkillsInput
        skills={skills}
        selected={selected}
        onSelectedChange={setSelected}
        listLabel="Selected skills"
      />

      <Button type="submit" disabled={pending || leaving || selected.length === 0}>
        {pending ? "Saving..." : "Get Started"}
      </Button>
      <button
        type="button"
        onClick={leave}
        disabled={pending || leaving}
        className="self-center text-sm text-gray-text underline hover:text-navy disabled:opacity-50"
      >
        {leaving ? "Returning to log in..." : "Back to log in"}
      </button>
    </form>
  );
}
