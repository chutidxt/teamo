"use client";

import { startTransition, useActionState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, FormError, Select, Textarea } from "@/components/ui/field";
import { submitApplication } from "./actions";

export function ApplyForm({ projectId, positions, backHref }: { projectId: string; positions: { id: string; name: string }[]; backHref: string }) {
  const [error, action, pending] = useActionState(submitApplication.bind(null, projectId), null);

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
      <FormError message={error ?? undefined} />
      <Field label="Position" htmlFor="apply-position">
        <Select id="apply-position" name="position" required defaultValue="">
          <option value="">Choose a position</option>
          {positions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </Select>
      </Field>
      <Field label="Introduction (optional)" htmlFor="apply-message" hint="The project owner will see this introduction with your application.">
        <Textarea id="apply-message" name="message" />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{pending ? "Submitting..." : "Submit application"}</Button>
        <ButtonLink variant="ghost" href={backHref}>Back to Project</ButtonLink>
      </div>
    </form>
  );
}
