"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { ContactInfoInput } from "@/components/ui/contact-info-input";
import { describedById, Field, FormError, Input, Textarea } from "@/components/ui/field";
import { contactInfoError, contactRowError, emptyContactRow, type ContactRow } from "@/lib/contact-info";
import {
  nameError,
  sanitizeLetters,
  sanitizeName,
  sanitizeStudentId,
  STUDENT_ID_LENGTH,
  studentIdError,
} from "@/lib/profile-validation";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import type { Row } from "@/types/app";
import { leaveOnboarding, saveProfile, type ProfileFormState } from "./actions";

type Values = {
  first_name: string;
  last_name: string;
  student_id: string;
  department_id: string;
  bio: string;
};
type Key = keyof Values;

const EMPTY: Values = { first_name: "", last_name: "", student_id: "", department_id: "", bio: "" };
const LETTERS_ONLY = "Letters only. Numbers and special characters are not allowed.";
const ORDER: Key[] = ["first_name", "last_name", "student_id", "department_id"];

export function ProfileForm({ departments }: { departments: Row<"departments">[] }) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(saveProfile, {});
  const [values, setValues] = useState<Values>(EMPTY);
  const [contacts, setContacts] = useState<ContactRow[]>([emptyContactRow()]);
  const [touched, setTouched] = useState<Partial<Record<Key, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  // แจ้งเตือนชั่วคราวเมื่อพิมพ์ตัวอักษรที่ไม่อนุญาต
  const [notice, setNotice] = useState<Partial<Record<Key, string>>>({});
  const formRef = useRef<HTMLFormElement>(null);

  const departmentOptions = useMemo(
    () => departments.map((d) => ({ value: d.department_id, label: d.department_name, group: d.faculty_name })),
    [departments],
  );

  const errors: Partial<Record<Key, string>> = {
    first_name: nameError(values.first_name, "first name"),
    last_name: nameError(values.last_name, "last name"),
    student_id: studentIdError(values.student_id),
    department_id: values.department_id ? undefined : "Select a department from the list.",
  };
  // แถวที่กรอกไม่ครบแสดง error ใต้แถวนั้นเอง ส่วนความยาวรวมแสดงใต้ช่อง Contact info
  const contactsIncomplete = contacts.some((row) => contactRowError(row));
  const contactsTooLong = contactInfoError(contacts);
  // รหัสซ้ำ (จาก server) แสดงจนกว่าจะแก้รหัส
  const serverIdError =
    state.studentIdError && state.studentIdError.studentId === values.student_id ? state.studentIdError.message : undefined;

  const [leaving, setLeaving] = useState(false);

  // เตือนก่อนออกจากหน้าเมื่อกรอกไปแล้ว (แบบเดียวกับ create project)
  const dirty = Object.values(values).some(Boolean) || contacts.some((row) => row.platform || row.value);
  const { requestLeave, dialog: leaveDialog, releaseGuard, rearmGuard } = useLeaveGuard({
    dirty,
    href: "/login",
    onLeave: () => {
      setLeaving(true);
      startTransition(() => leaveOnboarding());
    },
    title: "Leave profile setup?",
    description: "Everything you entered will be lost.",
    confirmLabel: "Leave",
    cancelLabel: "Keep editing",
  });
  // บันทึกไม่สำเร็จ: กลับมาเตือนตามเดิม
  useEffect(() => {
    if (state.error || state.studentIdError) rearmGuard();
  }, [state, rearmGuard]);

  /** error จริงที่ต้องแสดงในตอนนี้ */
  function errorFor(key: Key) {
    if (key === "student_id") {
      if (serverIdError) return serverIdError;
      // เกิน 11 หลักแจ้งทันที, ไม่ครบแจ้งเมื่อออกจากช่องหรือกดส่ง
      if (values.student_id.length > STUDENT_ID_LENGTH) return errors.student_id;
    }
    return submitted || touched[key] ? errors[key] : undefined;
  }

  const shown = (key: Key) => errorFor(key) ?? notice[key];
  const invalid = (key: Key) => (errorFor(key) ? true : undefined);

  function set(key: Key, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function filtered(key: Key, sanitize: (s: string) => string, message: string) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      const el = e.currentTarget;
      const raw = el.value;
      const clean = sanitize(raw);
      set(key, clean);
      setNotice((n) => ({ ...n, [key]: clean !== raw ? message : undefined }));
      if (clean !== raw) {
        // คืนตำแหน่ง cursor หลังตัดตัวอักษรที่ไม่อนุญาตออก (หลัง React อัปเดตค่าในช่องแล้ว)
        const caret = sanitize(raw.slice(0, el.selectionStart ?? raw.length)).length;
        queueMicrotask(() => el.setSelectionRange(caret, caret));
      }
    };
  }

  const touch = (key: Key) => () => setTouched((t) => ({ ...t, [key]: true }));

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    // ส่งเองแทน <form action> เพื่อไม่ให้ React ล้างค่าในฟอร์มหลังส่ง
    e.preventDefault();
    setSubmitted(true);
    const firstInvalid = ORDER.find((key) => errors[key] || (key === "student_id" && serverIdError));
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`#${firstInvalid}`)?.focus();
      return;
    }
    if (contactsIncomplete || contactsTooLong) {
      formRef.current?.querySelector<HTMLElement>("#contact_info")?.focus();
      return;
    }
    const formData = new FormData(e.currentTarget);
    // กำลังไปหน้าถัดไปเอง ไม่ต้องเตือน
    releaseGuard();
    startTransition(() => action(formData));
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={state.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Firstname" htmlFor="first_name" required error={shown("first_name")}>
          <Input
            id="first_name"
            name="first_name"
            autoComplete="given-name"
            value={values.first_name}
            onChange={filtered("first_name", sanitizeName, LETTERS_ONLY)}
            onBlur={touch("first_name")}
            aria-invalid={invalid("first_name")}
            aria-describedby={describedById("first_name")}
            aria-required="true"
          />
        </Field>
        <Field label="Lastname" htmlFor="last_name" required error={shown("last_name")}>
          <Input
            id="last_name"
            name="last_name"
            autoComplete="family-name"
            value={values.last_name}
            onChange={filtered("last_name", sanitizeName, LETTERS_ONLY)}
            onBlur={touch("last_name")}
            aria-invalid={invalid("last_name")}
            aria-describedby={describedById("last_name")}
            aria-required="true"
          />
        </Field>
      </div>
      <Field
        label="Student ID"
        htmlFor="student_id"
        required
        error={shown("student_id")}
        hint={`${STUDENT_ID_LENGTH} digits (${values.student_id.length}/${STUDENT_ID_LENGTH})`}
      >
        <Input
          id="student_id"
          name="student_id"
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. 680xxxxxxxx"
          value={values.student_id}
          onChange={filtered("student_id", sanitizeStudentId, "Numbers only.")}
          onBlur={touch("student_id")}
          aria-invalid={invalid("student_id")}
          aria-describedby={describedById("student_id")}
          aria-required="true"
        />
      </Field>
      <Field label="Department" htmlFor="department_id" required error={shown("department_id")} hint="Search by department or faculty name.">
        <Combobox
          id="department_id"
          name="department_id"
          options={departmentOptions}
          value={values.department_id}
          onValueChange={(v) => set("department_id", v)}
          sanitize={sanitizeLetters}
          onInputFiltered={(rejected) =>
            setNotice((n) => ({ ...n, department_id: rejected ? LETTERS_ONLY : undefined }))
          }
          onBlur={touch("department_id")}
          placeholder="Search department or faculty"
          emptyMessage="No matching department or faculty"
          aria-invalid={invalid("department_id")}
          aria-describedby={describedById("department_id")}
          aria-required="true"
        />
      </Field>
      <Field label="Bio" htmlFor="bio">
        <Textarea
          id="bio"
          name="bio"
          placeholder="Tell us a bit about yourself..."
          value={values.bio}
          onChange={(e) => set("bio", e.target.value)}
        />
      </Field>
      <Field
        label="Contact info"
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
      <Button type="submit" disabled={pending || leaving}>
        {pending ? "Saving..." : "Continue"}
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
