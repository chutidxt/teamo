"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PencilIcon } from "@/components/ui/icons";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { PageHeader } from "@/components/ui/page-header";
import type { SelectedSkill } from "@/components/ui/skills-input";
import { cn } from "@/lib/cn";
import { parseContactInfo } from "@/lib/contact-info";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import type { Row } from "@/types/app";
import { ACCOUNT_HEADING_ID, EditProfileForm } from "./edit-profile-form";

export type AccountProfileProps = {
  profile: Row<"users">;
  departments: Row<"departments">[];
  skills: Row<"skills">[];
  mySkills: SelectedSkill[];
};

// กล่องค่าที่อ่านอย่างเดียว: ขนาดเท่าช่อง input ของโหมดแก้ไข แต่พื้นเทาและไม่มีเส้นขอบ
// สีตัวหนังสือแยกเป็นสอง class เพราะ cn() ไม่ได้ตัด class ที่ชนกันออกให้
const box = "rounded-lg border border-gray-bg bg-gray-bg px-4 py-3 text-sm [overflow-wrap:anywhere]";
const valueBox = `${box} text-navy`;
const emptyBox = `${box} text-gray-text`;

/** หน้า My Account: เปิดมาเป็นโหมดดู กด Edit profile จึงแก้ได้ บันทึกแล้วกลับมาโหมดดู */
export function AccountProfile(props: AccountProfileProps) {
  const [editing, setEditing] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  // โหมดแก้ไขมีการแก้ที่ยังไม่ได้บันทึก
  const [dirty, setDirty] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  // กลับจากโหมดแก้ไข: คืน focus ให้ปุ่ม Edit profile (ปุ่ม Save/Cancel ที่เพิ่งกดหายไปแล้ว)
  useEffect(() => {
    if (editing || !returnFocus.current) return;
    returnFocus.current = false;
    editButton.current?.focus();
  }, [editing]);

  // เตือนก่อนออกจากหน้าเมื่อแก้ไปแล้วแต่ยังไม่ได้บันทึก (แบบเดียวกับ sign up และ create project):
  // กดลิงก์ไปหน้าอื่น, Back, F5 / Ctrl-Cmd+R ถามด้วย modal ของเรา ส่วนปุ่ม reload และการปิดแท็บใช้คำเตือนของเบราว์เซอร์
  // เรียกที่นี่ (ไม่ใช่ในฟอร์ม) เพื่อให้ทั้งหน้าใช้ guard ตัวเดียว แม้เข้าออกโหมดแก้ไขหลายรอบ
  const { dialog: leaveDialog } = useLeaveGuard({
    dirty: editing && dirty,
    href: "/account",
    title: "Discard changes?",
    description: "Your edits to your profile won't be saved.",
    confirmLabel: "Discard",
    cancelLabel: "Keep editing",
  });

  function leaveEdit(saved: boolean) {
    returnFocus.current = true;
    setDirty(false);
    setJustSaved(saved);
    setEditing(false);
  }

  if (editing) {
    return (
      <>
        <EditProfileForm {...props} onDirtyChange={setDirty} onCancel={() => leaveEdit(false)} onSaved={() => leaveEdit(true)} />
        {leaveDialog}
      </>
    );
  }

  return (
    <>
      <PageHeader headingId={ACCOUNT_HEADING_ID} title="My Account" description="Your profile, as you have saved it.">
        <Button
          ref={editButton}
          type="button"
          onClick={() => {
            setJustSaved(false);
            setEditing(true);
          }}
        >
          <PencilIcon className="size-4" />
          Edit profile
        </Button>
      </PageHeader>

      {justSaved && (
        <p role="status" className="rounded-lg bg-success/10 px-4 py-3 text-sm text-success">
          Profile saved.
        </p>
      )}

      <ProfileView {...props} />
    </>
  );
}

function ProfileView({ profile, departments, skills, mySkills }: AccountProfileProps) {
  const department = departments.find((d) => d.department_id === profile.department_id);
  const contacts = parseContactInfo(profile.contact_info);
  const nameOf = (id: string) => skills.find((s) => s.skill_id === id)?.skill_name ?? "";

  return (
    <Card className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold">Profile photo</p>
        <div className="flex items-center gap-4">
          {profile.profile_image_url ? (
            <img src={profile.profile_image_url} alt="" className="size-28 shrink-0 rounded-full border border-border object-cover" />
          ) : (
            <InitialsAvatar
              name={profile.first_name}
              className="size-28 rounded-full border border-border bg-soft-peach text-4xl font-bold text-primary"
            />
          )}
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-xl font-bold [overflow-wrap:anywhere]">
              {profile.first_name} {profile.last_name}
            </p>
            {department ? (
              <>
                <p className="text-sm text-gray-text">{department.department_name}</p>
                <p className="text-sm text-gray-text">{department.faculty_name}</p>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <hr className="border-border" />

      <dl className="flex flex-col gap-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <ViewField label="First name">
            <p className={valueBox}>{profile.first_name}</p>
          </ViewField>
          <ViewField label="Last name">
            <p className={valueBox}>{profile.last_name}</p>
          </ViewField>
        </div>

        <ViewField label="Student ID">
          <p className={valueBox}>{profile.student_id}</p>
        </ViewField>

        <ViewField label="Department">
          <div className={valueBox}>
            {department ? (
              <>
                <p>{department.department_name}</p>
                <p className="text-xs text-gray-text">{department.faculty_name}</p>
              </>
            ) : (
              <p className="text-gray-text">No department selected.</p>
            )}
          </div>
        </ViewField>

        <ViewField label="Bio">
          {profile.bio ? (
            <p className={cn(valueBox, "min-h-28 whitespace-pre-line")}>{profile.bio}</p>
          ) : (
            <p className={emptyBox}>No bio yet.</p>
          )}
        </ViewField>

        <ViewField label="Skills" hint="Project owners see these when you apply.">
          {mySkills.length ? (
            <ul className="flex flex-wrap gap-2">
              {mySkills.map((x) => (
                <li
                  key={x.skillId}
                  className="rounded-full border border-light-orange bg-soft-peach px-4 py-1 text-sm font-semibold text-navy"
                >
                  {nameOf(x.skillId)} • {x.level}
                </li>
              ))}
            </ul>
          ) : (
            <p className={emptyBox}>No skills yet.</p>
          )}
        </ViewField>

        <ViewField label="Contact info" hint="Only owners of projects you apply to can see this.">
          {contacts.length ? (
            <ul className="flex flex-col gap-2">
              {contacts.map((row, index) => (
                <li key={index} className={cn(valueBox, "flex gap-3")}>
                  {row.platform ? <span className="w-28 shrink-0 font-medium text-gray-text">{row.platform}</span> : null}
                  <span className="min-w-0">{row.value}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={emptyBox}>No contact info yet.</p>
          )}
        </ViewField>
      </dl>
    </Card>
  );
}

function ViewField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <dt className="text-sm font-semibold text-navy">{label}</dt>
      <dd className="flex flex-col gap-1.5">
        {children}
        {hint ? <p className="text-xs text-gray-text">{hint}</p> : null}
      </dd>
    </div>
  );
}
