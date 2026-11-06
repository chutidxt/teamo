"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import type { Row } from "@/types/app";
import { saveProfile, type FormState } from "./actions";

export function ProfileForm({ departments }: { departments: Row<"departments">[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, {});

  const faculties = new Map<string, Row<"departments">[]>();
  for (const d of departments) faculties.set(d.faculty_name, [...(faculties.get(d.faculty_name) ?? []), d]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormError message={state.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Firstname" htmlFor="first_name">
          <Input id="first_name" name="first_name" required />
        </Field>
        <Field label="Lastname" htmlFor="last_name">
          <Input id="last_name" name="last_name" required />
        </Field>
      </div>
      <Field label="Student ID" htmlFor="student_id">
        <Input id="student_id" name="student_id" inputMode="numeric" placeholder="e.g. 680xxxxxxxx" required />
      </Field>
      <Field label="Department" htmlFor="department_id">
        <Select id="department_id" name="department_id" defaultValue="" required>
          <option value="" disabled>
            เลือกภาควิชา
          </option>
          {[...faculties].map(([faculty, items]) => (
            <optgroup key={faculty} label={faculty}>
              {items.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_name}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </Field>
      <Field label="Bio" htmlFor="bio">
        <Textarea id="bio" name="bio" placeholder="Tell us a bit about yourself..." />
      </Field>
      <Field label="Contact info" htmlFor="contact_info" hint="เห็นได้เฉพาะเจ้าของโปรเจกต์ที่คุณสมัครไป">
        <Input id="contact_info" name="contact_info" placeholder="Line ID, Discord, GitHub..." />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "กำลังบันทึก..." : "Continue"}
      </Button>
    </form>
  );
}
