"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ContactInfoInput } from "@/components/ui/contact-info-input";
import { describedById, Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { ImageUpload } from "@/components/ui/image-upload";
import { contactInfoError, parseContactInfo } from "@/lib/contact-info";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import type { Row } from "@/types/app";
import { updateProfile, type FormState } from "./actions";

export function EditProfileForm({
  profile,
  departments,
}: {
  profile: Row<"users">;
  departments: Row<"departments">[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const baseline = useRef<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [, setEdits] = useState(0);
  const [state, action, pending] = useActionState<FormState, FormData>(async (previous, data) => {
    const result = await updateProfile(previous, data);
    if (result.saved) {
      baseline.current = null;
      setDirty(false);
    }
    return result;
  }, {});
  const [contacts, setContacts] = useState(() => parseContactInfo(profile.contact_info));
  const { dialog: leaveDialog } = useLeaveGuard({
    dirty,
    href: "/account",
    title: "Discard your profile changes?",
    description: "Your profile edits won't be saved.",
  });
  const changed = () => setEdits((value) => value + 1);

  useEffect(() => {
    if (!formRef.current || pending) return;
    const current = JSON.stringify([...new FormData(formRef.current)].map(([name, value]) => [
      name, value instanceof File ? (value.size ? `${value.name}:${value.size}:${value.lastModified}` : "") : value,
    ]));
    if (baseline.current === null) baseline.current = current;
    setDirty(current !== baseline.current);
  });

  const faculties = new Map<string, Row<"departments">[]>();
  for (const d of departments) faculties.set(d.faculty_name, [...(faculties.get(d.faculty_name) ?? []), d]);

  return (
    <form ref={formRef} onChange={changed} onSubmit={(event) => {
      event.preventDefault();
      if (pending) return;
      const data = new FormData(event.currentTarget);
      startTransition(() => action(data));
    }} className="flex flex-col gap-6">
      {leaveDialog}
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-6">
        <FormError message={state.error} />
        {state.saved && (
          <p role="status" className="rounded-lg bg-success/10 px-4 py-3 text-sm text-success">
            Profile saved.
          </p>
        )}

        {/* key: เมื่อบันทึกสำเร็จ URL รูปเปลี่ยน คอมโพเนนต์จะเริ่มใหม่และล้างรูปที่เลือกค้างไว้ */}
        <ImageUpload
          key={profile.profile_image_url ?? "none"}
          name="profile_image"
          label="Profile photo"
          initialUrl={profile.profile_image_url}
          onChange={changed}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="first_name">
            <Input id="first_name" name="first_name" defaultValue={profile.first_name} required />
          </Field>
          <Field label="Last name" htmlFor="last_name">
            <Input id="last_name" name="last_name" defaultValue={profile.last_name} required />
          </Field>
        </div>

        <Field label="Student ID" htmlFor="student_id" hint="Cannot be changed">
          <Input id="student_id" value={profile.student_id} disabled readOnly />
        </Field>

        <Field label="Department" htmlFor="department_id">
          <Select id="department_id" name="department_id" defaultValue={profile.department_id} required>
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
          <Textarea id="bio" name="bio" defaultValue={profile.bio ?? ""} />
        </Field>

        <Field
          label="Contact info"
          htmlFor="contact_info"
          error={contactInfoError(contacts)}
          hint="Only owners of projects you apply to can see this"
        >
          <ContactInfoInput
            id="contact_info"
            name="contact_info"
            rows={contacts}
            onRowsChange={setContacts}
            showErrors
            aria-describedby={describedById("contact_info")}
          />
        </Field>

        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving..." : "Save changes"}
        </Button>
      </fieldset>
    </form>
  );
}
