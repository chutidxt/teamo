"use client";

import { startTransition, useActionState, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, FormError, Textarea } from "@/components/ui/field";
import { ListSelect } from "@/components/ui/list-select";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import { submitApplication } from "./actions";

export function ApplyForm({ projectId, positions, userSkillIds, backHref = `/projects/${projectId}` }: {
  projectId: string;
  positions: { id: string; name: string; skills: { id: string; name: string }[] | null }[];
  userSkillIds: string[] | null;
  backHref?: string;
}) {
  const [error, action, pending] = useActionState(submitApplication.bind(null, projectId), null);
  const [positionId, setPositionId] = useState("");
  const [message, setMessage] = useState("");
  const { dialog: leaveDialog } = useLeaveGuard({
    dirty: Boolean(positionId || message),
    href: backHref,
    title: "Discard your application?",
    description: "Your position selection and introduction won't be saved.",
  });
  const selectedPosition = positions.find(({ id }) => id === positionId);
  const skills = selectedPosition?.skills;
  const matchedCount = skills?.filter(({ id }) => userSkillIds?.includes(id)).length ?? 0;

  return (
    <form
      action={action}
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
    >
      {leaveDialog}
      <FormError message={error ?? undefined} />
      <Field label="Position" htmlFor="apply-position">
        <ListSelect
          id="apply-position"
          name="position"
          className="min-h-12 rounded-xl"
          placeholder="Choose a position"
          value={positionId}
          onValueChange={setPositionId}
          options={positions.map(({ id, name }) => ({ value: id, label: name }))}
        />
      </Field>
      <div aria-live="polite" aria-atomic="true" className="empty:hidden">
        {selectedPosition && skills === null ? (
          <p className="text-sm text-gray-text">Could not load recommended skills. You can still apply.</p>
        ) : skills && skills.length > 0 ? (
          <section aria-labelledby="recommended-skills-heading" className="flex flex-col gap-3 rounded-xl border border-border bg-gray-bg/50 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="recommended-skills-heading" className="text-sm font-semibold">Recommended skills</h2>
              {userSkillIds !== null && (
                <span className="text-xs font-medium text-slate">{matchedCount}/{skills.length} in your profile</span>
              )}
            </div>
            <p className="text-xs text-gray-text">Skills the project owner recommends for {selectedPosition?.name}.</p>
            <ul className="flex flex-wrap gap-2">
              {skills.map(({ id, name }) => {
                const matched = userSkillIds?.includes(id);
                return (
                  <li key={id} className="min-w-0 max-w-full">
                    <Badge tone={matched ? "success" : "neutral"} className="max-w-full whitespace-normal wrap-break-word">
                      {name}
                      <span className="font-normal">{userSkillIds === null ? "" : matched ? "· In your profile" : "· Not in your profile"}</span>
                    </Badge>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-gray-text">
              {userSkillIds === null
                ? "Could not load your profile skills. These skills are optional, and you can still apply."
                : matchedCount === skills.length
                  ? "You have all the recommended skills in your profile."
                  : "You can still apply even if you don't have all the recommended skills."}
            </p>
          </section>
        ) : null}
      </div>
      <Field label="Introduction (optional)" htmlFor="apply-message" hint="The project owner will see this introduction with your application.">
        <Textarea id="apply-message" name="message" value={message} onChange={(event) => setMessage(event.currentTarget.value)} />
      </Field>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <ButtonLink variant="outline" href={backHref}>Back to project</ButtonLink>
        <Button type="submit" disabled={pending}>{pending ? "Submitting…" : "Submit application"}</Button>
      </div>
    </form>
  );
}
