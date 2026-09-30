import { requireUser } from "@/lib/auth";
import { references } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "@/components/page-heading";
import { ActionForm } from "@/components/action-form";
import { saveProfile } from "@/app/actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Notice } from "@/components/ui/notice";
import { statusLabels } from "@/lib/labels";

export default async function EditProfile() {
  const { user, profile } = await requireUser("/profile/edit", false);
  const ref = await references();
  const db = await createClient();
  const { data: skills, error } = await db
    .from("user_skills")
    .select("*")
    .eq("user_id", user.id);
  if (error) throw new Error("โหลด Skill ไม่สำเร็จ");
  return (
    <main id="main" className="mx-auto max-w-3xl px-5 py-12">
      <PageHeading
        eyebrow="INTRODUCE YOURSELF"
        title={profile ? "ปรับโปรไฟล์ให้เป็นคุณ" : "ให้ทีมได้รู้จักคุณ"}
        description="บอกสิ่งที่คุณถนัด สิ่งที่อยากเรียนรู้ และช่องทางที่เพื่อนร่วมทีมติดต่อได้"
      />
      <div className="bg-card rounded-xl border p-6 sm:p-8">
        {!ref.departments.length && (
          <Notice error="ยังไม่มีรายการภาควิชา ผู้ดูแลต้องเพิ่มรายการที่ทีมยืนยัน หรือใช้ fixture สมมติสำหรับ demo ก่อน" />
        )}
        <ActionForm action={saveProfile}>
          <p className="text-muted-foreground text-sm">บัญชี: {user.email}</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field htmlFor="first_name" label="ชื่อ">
              <Input
                id="first_name"
                name="first_name"
                defaultValue={profile?.first_name}
                required
                maxLength={80}
                autoComplete="given-name"
              />
            </Field>
            <Field htmlFor="last_name" label="นามสกุล">
              <Input
                id="last_name"
                name="last_name"
                defaultValue={profile?.last_name}
                required
                maxLength={80}
                autoComplete="family-name"
              />
            </Field>
          </div>
          <Field
            htmlFor="student_id"
            label="รหัสนักศึกษา"
            help="ตัวเลข 11 หลัก ต้องไม่ซ้ำกับบัญชีอื่น"
          >
            <Input
              id="student_id"
              name="student_id"
              defaultValue={profile?.student_id}
              pattern="[0-9]{11}"
              inputMode="numeric"
              maxLength={11}
              required
            />
          </Field>
          <Field htmlFor="department_id" label="ภาควิชา / คณะ">
            <Select
              id="department_id"
              name="department_id"
              defaultValue={profile?.department_id ?? ""}
              required
            >
              <option value="" disabled>
                เลือกภาควิชา
              </option>
              {ref.departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_name} · {d.faculty_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            htmlFor="bio"
            label="เกี่ยวกับคุณ"
            help="ความสนใจ ประสบการณ์ หรือสิ่งที่อยากลองทำ"
          >
            <Textarea
              id="bio"
              name="bio"
              defaultValue={profile?.bio ?? ""}
              maxLength={1000}
            />
          </Field>
          <Field
            htmlFor="contact_info"
            label="ช่องทางติดต่อ"
            help="ผู้ใช้ที่เข้าสู่ระบบอ่านข้อมูลนี้ได้ตามกติกาชั่วคราว ใช้ข้อมูลสมมติสำหรับ demo"
          >
            <Input
              id="contact_info"
              name="contact_info"
              defaultValue={profile?.contact_info ?? ""}
              maxLength={500}
              placeholder="เช่น LINE หรือช่องทางติดต่อสำหรับทีม"
            />
          </Field>
          <fieldset className="space-y-4 border-t pt-5">
            <legend className="px-1 text-lg font-semibold">Skill ของคุณ</legend>
            <p className="text-muted-foreground text-xs">
              เลือก Skill ที่มี และระบุระดับของแต่ละรายการ
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {ref.skills.map((s) => {
                const existing = skills?.find((v) => v.skill_id === s.skill_id);
                return (
                  <div
                    key={s.skill_id}
                    className="space-y-2 rounded-lg border p-3"
                  >
                    <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
                      <input
                        className="accent-primary size-4"
                        type="checkbox"
                        name="skill_id"
                        value={s.skill_id}
                        defaultChecked={Boolean(existing)}
                      />
                      {s.skill_name}
                    </label>
                    <Select
                      name={`level_${s.skill_id}`}
                      aria-label={`ระดับ ${s.skill_name}`}
                      defaultValue={existing?.skill_level ?? "BEGINNER"}
                    >
                      {["BEGINNER", "INTERMEDIATE", "ADVANCED"].map((level) => (
                        <option value={level} key={level}>
                          {statusLabels[level]}
                        </option>
                      ))}
                    </Select>
                  </div>
                );
              })}
            </div>
          </fieldset>
          <SubmitButton disabled={!ref.departments.length}>
            บันทึกโปรไฟล์
          </SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
