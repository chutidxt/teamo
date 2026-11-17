"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { ContactInfoInput } from "@/components/ui/contact-info-input";
import { describedById, Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { ImageUpload } from "@/components/ui/image-upload";
import { contactInfoError, parseContactInfo } from "@/lib/contact-info";
import type { Row } from "@/types/app";
import { updateProfile, type FormState } from "./actions";

export function EditProfileForm({
  profile,
  departments,
}: {
  profile: Row<"users">;
  departments: Row<"departments">[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, {});
  const [contacts, setContacts] = useState(() => parseContactInfo(profile.contact_info));

  const faculties = new Map<string, Row<"departments">[]>();
  for (const d of departments) faculties.set(d.faculty_name, [...(faculties.get(d.faculty_name) ?? []), d]);

  return (
    <form action={action} className="flex flex-col gap-6">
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
    </form>
  );
}
