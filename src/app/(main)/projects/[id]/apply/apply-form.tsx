"use client";

import { startTransition, useActionState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, FormError, Select, Textarea } from "@/components/ui/field";
import { submitApplication } from "./actions";

export function ApplyForm({ projectId, positions }: { projectId: string; positions: { id: string; name: string }[] }) {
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
      <Field label="ตำแหน่งที่ต้องการสมัคร" htmlFor="apply-position">
        <Select id="apply-position" name="position" required defaultValue="">
          <option value="">เลือกตำแหน่ง</option>
          {positions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </Select>
      </Field>
      <Field label="ข้อความแนะนำตัว (ไม่บังคับ)" htmlFor="apply-message" hint="เจ้าของโปรเจกต์จะเห็นข้อความนี้ในใบสมัคร">
        <Textarea id="apply-message" name="message" />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{pending ? "กำลังส่งใบสมัคร..." : "ส่งใบสมัคร"}</Button>
        <ButtonLink variant="ghost" href={`/projects/${projectId}`}>กลับไปที่โปรเจกต์</ButtonLink>
      </div>
    </form>
  );
}
