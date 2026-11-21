"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { cn } from "@/lib/cn";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { ContactInfoInput } from "@/components/ui/contact-info-input";
import { describedById, Field, FormError, Input, Textarea } from "@/components/ui/field";
import { CheckIcon } from "@/components/ui/icons";
import { ImageUpload } from "@/components/ui/image-upload";
import { PageHeader } from "@/components/ui/page-header";
import { SkillsInput, type SelectedSkill } from "@/components/ui/skills-input";
import { contactInfoError, contactRowError, parseContactInfo, serializeContactInfo } from "@/lib/contact-info";
import { nameError, sanitizeLetters, sanitizeName } from "@/lib/profile-validation";
import type { AccountProfileProps } from "./account-profile";
import { updateProfile, type FormState } from "./actions";

export const ACCOUNT_HEADING_ID = "account-heading";

type Values = { first_name: string; last_name: string; department_id: string; bio: string };
/** ช่องที่จำเป็นและแก้ได้ (รหัสนักศึกษาจำเป็นแต่แก้ไม่ได้) */
type RequiredKey = "first_name" | "last_name" | "department_id";

const LETTERS_ONLY = "Letters only. Numbers and special characters are not allowed.";
const BIO_MAX = 500;
const SECTION = "flex flex-col gap-4 border-b border-border p-5 sm:p-6";
const SECTION_TITLE = "text-base font-semibold";
const ORDER: RequiredKey[] = ["first_name", "last_name", "department_id"];

type Props = AccountProfileProps & {
  /** บอกหน้าแม่ว่ามีการแก้ที่ยังไม่ได้บันทึกหรือไม่ (ใช้กับ leave guard) */
  onDirtyChange: (dirty: boolean) => void;
  /** ออกจากโหมดแก้ไขโดยไม่บันทึก */
  onCancel: () => void;
  /** บันทึกสำเร็จ */
  onSaved: () => void;
};

/** โหมดแก้ไขของหน้า My Account: ช่องเดียวกับโหมดดู แต่แก้ได้ และปุ่มด้านขวาเป็น Save changes */
export function EditProfileForm({ profile, departments, skills, mySkills, onDirtyChange, onCancel, onSaved }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, {});

  // ค่าตอนเริ่มแก้ ใช้เทียบว่ามีอะไรเปลี่ยนหรือยัง
  const [initial] = useState(() => ({
    values: {
      first_name: profile.first_name,
      last_name: profile.last_name,
      department_id: profile.department_id,
      bio: profile.bio ?? "",
    } satisfies Values,
    contacts: parseContactInfo(profile.contact_info),
    skills: mySkills,
  }));
  const [values, setValues] = useState<Values>(initial.values);
  const [contacts, setContacts] = useState(initial.contacts);
  const [selected, setSelected] = useState<SelectedSkill[]>(initial.skills);
  const [skillDraft, setSkillDraft] = useState(false);
  const [imageChanged, setImageChanged] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<RequiredKey, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  // แจ้งเตือนชั่วคราวเมื่อพิมพ์ตัวอักษรที่ไม่อนุญาต
  const [notice, setNotice] = useState<Partial<Record<RequiredKey, string>>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // เข้าโหมดแก้ไข: ย้าย focus มาที่ฟอร์ม (ปุ่ม Edit profile ที่เพิ่งกดหายไปแล้ว) โดยไม่เลื่อนหน้าและไม่เปิดคีย์บอร์ดบนมือถือ
  useEffect(() => {
    formRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (state.saved) onSaved();
  }, [state, onSaved]);

  const departmentOptions = useMemo(
    () => departments.map((d) => ({ value: d.department_id, label: d.department_name, group: d.faculty_name })),
    [departments],
  );

  const errors: Partial<Record<RequiredKey, string>> = {
    first_name: nameError(values.first_name, "first name"),
    last_name: nameError(values.last_name, "last name"),
    department_id: values.department_id ? undefined : "Select a department from the list.",
  };
  // แถวที่กรอกไม่ครบแสดง error ใต้แถวนั้นเอง ส่วนความยาวรวมแสดงใต้ช่อง Contact info
  const contactsIncomplete = contacts.some((row) => contactRowError(row));
  const contactsTooLong = contactInfoError(contacts);
  const skillsError = selected.length === 0 ? "Choose at least one skill." : undefined;

  const dirty =
    skillDraft ||
    imageChanged ||
    ORDER.some((key) => values[key] !== initial.values[key]) ||
    values.bio !== initial.values.bio ||
    serializeContactInfo(contacts) !== serializeContactInfo(initial.contacts) ||
    selected.length !== initial.skills.length ||
    selected.some((x) => initial.skills.find((s) => s.skillId === x.skillId)?.level !== x.level);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const errorFor = (key: RequiredKey) => (submitted || touched[key] ? errors[key] : undefined);
  const shown = (key: RequiredKey) => errorFor(key) ?? notice[key];
  const invalid = (key: RequiredKey) => (errorFor(key) ? true : undefined);
  const touch = (key: RequiredKey) => () => setTouched((t) => ({ ...t, [key]: true }));

  function set(key: keyof Values, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  // ชื่อรับเฉพาะตัวอักษร (กติกาเดียวกับตอนสมัคร)
  function nameChange(key: "first_name" | "last_name") {
    return (e: ChangeEvent<HTMLInputElement>) => {
      const el = e.currentTarget;
      const raw = el.value;
      const clean = sanitizeName(raw);
      set(key, clean);
      setNotice((n) => ({ ...n, [key]: clean !== raw ? LETTERS_ONLY : undefined }));
      if (clean !== raw) {
        // คืนตำแหน่ง cursor หลังตัดตัวอักษรที่ไม่อนุญาตออก (หลัง React อัปเดตค่าในช่องแล้ว)
        const caret = sanitizeName(raw.slice(0, el.selectionStart ?? raw.length)).length;
        queueMicrotask(() => el.setSelectionRange(caret, caret));
      }
    };
  }

  function focusField(id: string) {
    formRef.current?.querySelector<HTMLElement>(`#${id}`)?.focus();
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    // ส่งเองแทน <form action> เพื่อไม่ให้ React ล้างค่าในฟอร์มเมื่อบันทึกไม่สำเร็จ
    e.preventDefault();
    setSubmitted(true);
    const firstInvalid = ORDER.find((key) => errors[key]);
    if (firstInvalid) return focusField(firstInvalid);
    if (skillsError) return focusField("skill");
    if (contactsIncomplete || contactsTooLong) return focusField("contact_info");
    const formData = new FormData(e.currentTarget);
    startTransition(() => action(formData));
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      tabIndex={-1}
      aria-labelledby={ACCOUNT_HEADING_ID}
      className="flex flex-col gap-6 outline-none"
    >
      <PageHeader headingId={ACCOUNT_HEADING_ID} title="My Account" description="Editing. Nothing changes until you save." />

      <FormError message={state.error} />

      <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-pure-white">
        <section aria-labelledby="photo-heading" className={SECTION}>
          <h2 id="photo-heading" className={SECTION_TITLE}>Photo</h2>
        {/* key: เมื่อบันทึกสำเร็จ URL รูปเปลี่ยน คอมโพเนนต์จะเริ่มใหม่และล้างรูปที่เลือกค้างไว้ */}
        <ImageUpload
          key={profile.profile_image_url ?? "none"}
          name="profile_image"
          label="Profile photo"
          initialUrl={profile.profile_image_url}
          crop
          hint="Saved when you save changes."
          onChange={setImageChanged}
        />
        </section>

        <section aria-labelledby="basic-heading" className={SECTION}>
          <h2 id="basic-heading" className={SECTION_TITLE}>Basic info</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="first_name" mark="required" error={shown("first_name")}>
            <Input
              id="first_name"
              name="first_name"
              autoComplete="given-name"
              value={values.first_name}
              onChange={nameChange("first_name")}
              onBlur={touch("first_name")}
              aria-invalid={invalid("first_name")}
              aria-describedby={describedById("first_name")}
              aria-required="true"
            />
          </Field>
          <Field label="Last name" htmlFor="last_name" mark="required" error={shown("last_name")}>
            <Input
              id="last_name"
              name="last_name"
              autoComplete="family-name"
              value={values.last_name}
              onChange={nameChange("last_name")}
              onBlur={touch("last_name")}
              aria-invalid={invalid("last_name")}
              aria-describedby={describedById("last_name")}
              aria-required="true"
            />
          </Field>
        </div>

        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-semibold text-navy">Student ID</p>
          <p className="rounded-lg bg-gray-bg px-4 py-3 text-sm text-slate">
            {profile.student_id} <span className="text-gray-text">· Can&apos;t be changed</span>
          </p>
        </div>

        <Field
          label="Department"
          htmlFor="department_id"
          mark="required"
          error={shown("department_id")}
          hint="Search by department or faculty name."
        >
          <Combobox
            id="department_id"
            name="department_id"
            options={departmentOptions}
            value={values.department_id}
            onValueChange={(v) => set("department_id", v)}
            sanitize={sanitizeLetters}
            onInputFiltered={(rejected) => setNotice((n) => ({ ...n, department_id: rejected ? LETTERS_ONLY : undefined }))}
            onBlur={touch("department_id")}
            placeholder="Search department or faculty"
            emptyMessage="No matching department or faculty"
            aria-invalid={invalid("department_id")}
            aria-describedby={describedById("department_id")}
            aria-required="true"
          />
        </Field>

        <Field label="Bio" mark="optional" htmlFor="bio" hint={`${values.bio.length} / ${BIO_MAX}`}>
          <Textarea
            id="bio"
            name="bio"
            maxLength={BIO_MAX}
            placeholder="Tell us a bit about yourself…"
            value={values.bio}
            onChange={(e) => set("bio", e.target.value)}
          />
        </Field>
        </section>

        <section aria-labelledby="skills-heading" className={SECTION}>
          <h2 id="skills-heading" className={SECTION_TITLE}>Skills</h2>
        <fieldset className="flex min-w-0 flex-col gap-1.5">
          <legend className="sr-only">Skills (required)</legend>
          <SkillsInput
            skills={skills}
            selected={selected}
            onSelectedChange={setSelected}
            onDraftChange={setSkillDraft}
            sublabels
            keepOne
          />
          {submitted && skillsError ? (
            <p role="alert" className="text-xs font-semibold text-danger">
              {skillsError}
            </p>
          ) : null}
          <p className="text-xs text-gray-text">Project owners see these when you apply.</p>
        </fieldset>
        </section>

        <section aria-labelledby="contact-heading" className={cn(SECTION, "border-b-0")}>
          <h2 id="contact-heading" className={SECTION_TITLE}>Contact</h2>
        <Field
          label="Contact info"
          mark="optional"
          htmlFor="contact_info"
          error={contactsTooLong}
          hint="Only owners of projects you apply to can see this."
        >
          <ContactInfoInput
            id="contact_info"
            name="contact_info"
            rows={contacts}
            onRowsChange={setContacts}
            showErrors={submitted}
            aria-describedby={describedById("contact_info")}
          />
        </Field>
        </section>
      </div>

      <div className="sticky bottom-3 z-10 flex flex-col gap-2 rounded-xl border border-border bg-pure-white p-3 shadow-picker sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" disabled={pending} onClick={() => (dirty ? setConfirmDiscard(true) : onCancel())}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          <CheckIcon className="size-4" />
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>

      {confirmDiscard ? (
        <ConfirmModal
          tone="danger"
          title="Discard changes?"
          description="Your edits to your profile won't be saved."
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          onConfirm={onCancel}
          onCancel={() => setConfirmDiscard(false)}
        />
      ) : null}
    </form>
  );
}
