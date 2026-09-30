"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveProject } from "@/app/actions";
import { ActionForm } from "./action-form";
import { Button } from "./ui/button";
import { Field, Input, Select, Textarea } from "./ui/field";
import { SubmitButton } from "./ui/submit-button";
import { PROJECT_STATUSES, POSITION_STATUSES } from "@/lib/project-rules";
import { statusLabels } from "@/lib/labels";
import type { Project, references } from "@/lib/data";

type Ref = Awaited<ReturnType<typeof references>>;
type Row = {
  key: string;
  id?: string;
  position: string;
  count: number;
  status: string;
  skills: string[];
};
function bangkokInput(date: string) {
  return new Date(new Date(date).getTime() + 7 * 3600000)
    .toISOString()
    .slice(0, 16);
}
export function ProjectForm({
  refData,
  project,
}: {
  refData: Ref;
  project?: Project;
}) {
  const [rows, setRows] = useState<Row[]>(
    project
      ? project.project_positions.map((p) => ({
          key: p.project_position_id,
          id: p.project_position_id,
          position: p.position_id,
          count: p.required_count,
          status: p.position_status,
          skills: p.project_position_skills.map((s) => s.skill_id),
        }))
      : [{ key: "new0", position: "", count: 1, status: "OPEN", skills: [] }],
  );
  const [serial, setSerial] = useState(1);
  const [maximum, setMaximum] = useState(project?.max_members ?? 4);
  const total =
    1 + rows.reduce((n, r) => n + (Number.isFinite(r.count) ? r.count : 0), 0);
  return (
    <ActionForm action={saveProject}>
      <input
        type="hidden"
        name="project_id"
        value={project?.project_id ?? ""}
      />
      <section className="bg-card space-y-5 rounded-xl border p-6 sm:p-8">
        <h2 className="text-lg font-semibold">เริ่มจากไอเดียของคุณ</h2>
        <Field htmlFor="title" label="ชื่อโปรเจกต์">
          <Input
            id="title"
            name="title"
            required
            minLength={3}
            maxLength={120}
            defaultValue={project?.title}
            placeholder="ตั้งชื่อให้ทีมอยากรู้จัก"
          />
        </Field>
        <Field
          htmlFor="description"
          label="อยากทำอะไร และกำลังหาใคร"
          help="เป้าหมาย ขอบเขตงาน และสิ่งที่เพื่อนร่วมทีมจะได้ลองทำ"
        >
          <Textarea
            id="description"
            name="description"
            required
            minLength={10}
            maxLength={10000}
            defaultValue={project?.description}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field htmlFor="project_type_id" label="ประเภทโปรเจกต์">
            <Select
              id="project_type_id"
              name="project_type_id"
              required
              defaultValue={
                project?.project_type_id ?? refData.types[0]?.project_type_id
              }
            >
              {refData.types.map((t) => (
                <option key={t.project_type_id} value={t.project_type_id}>
                  {statusLabels[t.type_name] ?? t.type_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field htmlFor="max_members" label="ขนาดทีมสูงสุด (รวมเจ้าของ)">
            <Input
              id="max_members"
              name="max_members"
              type="number"
              required
              min={2}
              max={50}
              value={maximum}
              onChange={(e) => setMaximum(Number(e.target.value))}
            />
          </Field>
          <Field
            htmlFor="deadline"
            label="ปิดรับสมัคร"
            help="วันและเวลาประเทศไทย"
          >
            <Input
              id="deadline"
              name="deadline"
              type="datetime-local"
              required
              defaultValue={
                project ? bangkokInput(project.deadline) : undefined
              }
            />
          </Field>
          <Field htmlFor="project_status" label="สถานะโปรเจกต์">
            <Select
              id="project_status"
              name="project_status"
              defaultValue={project?.project_status ?? "OPEN"}
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabels[s]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </section>
      <section className="bg-card space-y-5 rounded-xl border p-6 sm:p-8">
        <div>
          <h2 className="text-lg font-semibold">ตำแหน่งที่อยากชวนมาร่วมทีม</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            เจ้าของ 1 คน + เปิดรับ {total - 1} คน / ทีมสูงสุด {maximum} คน
          </p>
          {total > maximum && (
            <p role="alert" className="text-primary mt-2 text-sm font-semibold">
              เพิ่มขนาดทีม หรือลดจำนวนที่เปิดรับก่อนบันทึก
            </p>
          )}
        </div>
        {rows.map((row, i) => (
          <fieldset key={row.key} className="space-y-4 rounded-lg border p-4">
            <legend className="px-2 text-sm font-bold">ตำแหน่ง {i + 1}</legend>
            <input type="hidden" name="row_key" value={row.key} />
            <input type="hidden" name={`id_${row.key}`} value={row.id ?? ""} />
            {row.id && (
              <input
                type="hidden"
                name={`position_${row.key}`}
                value={row.position}
              />
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <Field htmlFor={`position_${row.key}`} label="ชื่อตำแหน่ง">
                <Select
                  id={`position_${row.key}`}
                  name={row.id ? undefined : `position_${row.key}`}
                  disabled={Boolean(row.id)}
                  required
                  defaultValue={row.position}
                >
                  <option value="" disabled>
                    เลือกตำแหน่ง
                  </option>
                  {refData.positions.map((p) => (
                    <option value={p.position_id} key={p.position_id}>
                      {p.position_name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field htmlFor={`count_${row.key}`} label="จำนวนรับ">
                <Input
                  id={`count_${row.key}`}
                  name={`count_${row.key}`}
                  type="number"
                  min={1}
                  max={49}
                  required
                  value={row.count}
                  onChange={(e) =>
                    setRows(
                      rows.map((r) =>
                        r.key === row.key
                          ? { ...r, count: Number(e.target.value) }
                          : r,
                      ),
                    )
                  }
                />
              </Field>
              <Field htmlFor={`status_${row.key}`} label="สถานะตำแหน่ง">
                <Select
                  id={`status_${row.key}`}
                  name={`status_${row.key}`}
                  defaultValue={row.status}
                >
                  {POSITION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {statusLabels[s]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <p className="text-muted-foreground text-xs">
              Skill ที่อยากให้มี (ไม่มี Skill ตรงก็สมัครได้)
            </p>
            <div className="flex flex-wrap gap-2">
              {refData.skills.map((s) => (
                <label
                  key={s.skill_id}
                  className="bg-muted flex min-h-11 items-center gap-2 rounded-lg px-3 text-xs"
                >
                  <input
                    className="accent-primary size-4"
                    type="checkbox"
                    name={`skills_${row.key}`}
                    value={s.skill_id}
                    defaultChecked={row.skills.includes(s.skill_id)}
                  />
                  {s.skill_name}
                </label>
              ))}
            </div>
            {rows.length > 1 && (
              <Button
                variant="ghost"
                onClick={() => setRows(rows.filter((r) => r.key !== row.key))}
              >
                <Trash2 className="size-4" />
                ลบตำแหน่งนี้
              </Button>
            )}
            {row.id && (
              <p className="text-muted-foreground text-xs">
                ตำแหน่งที่มีใบสมัครแล้วลบไม่ได้ ให้เปลี่ยนสถานะเป็นปิดรับ
              </p>
            )}
          </fieldset>
        ))}
        <Button
          variant="outline"
          disabled={rows.length >= Math.min(refData.positions.length, 20)}
          onClick={() => {
            setRows([
              ...rows,
              {
                key: `new${serial}`,
                position: "",
                count: 1,
                status: "OPEN",
                skills: [],
              },
            ]);
            setSerial(serial + 1);
          }}
        >
          <Plus className="size-4" />
          เพิ่มตำแหน่ง
        </Button>
      </section>
      <SubmitButton
        disabled={
          total > maximum || !refData.types.length || !refData.positions.length
        }
      >
        {project ? "บันทึกการเปลี่ยนแปลง" : "สร้างโปรเจกต์"}
      </SubmitButton>
    </ActionForm>
  );
}
