"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import {
  CONTACT_PLATFORM_MAX,
  CONTACT_PLATFORM_SUGGESTIONS,
  CONTACT_ROWS_MAX,
  contactRowError,
  emptyContactRow,
  sanitizeContactPlatform,
  sanitizeContactValue,
  serializeContactInfo,
  type ContactRow,
} from "@/lib/contact-info";

type Props = {
  /** id ของช่องแรก ใช้กับ <label htmlFor> */
  id: string;
  /** ชื่อที่ส่งไปกับฟอร์ม (ค่ารวมทุกช่องทางอยู่ใน hidden input) */
  name: string;
  rows: ContactRow[];
  onRowsChange: (rows: ContactRow[]) => void;
  /** แสดง error ของแถวที่กรอกไม่ครบ (เช่น หลังกดส่ง) */
  showErrors?: boolean;
  "aria-describedby"?: string;
};

/** กรอกช่องทางติดต่อเป็นคู่ "ช่องทาง" + "ชื่อหรือลิงก์" เพิ่มได้หลายช่องทาง */
export function ContactInfoInput({ id, name, rows, onRowsChange, showErrors, ...aria }: Props) {
  const listId = useId();
  const visible = rows.length ? rows : [emptyContactRow()];

  function update(index: number, patch: Partial<ContactRow>) {
    onRowsChange(visible.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function remove(index: number) {
    const next = visible.filter((_, i) => i !== index);
    onRowsChange(next.length ? next : [emptyContactRow()]);
  }

  return (
    <div className="flex flex-col gap-3">
      <datalist id={listId}>
        {CONTACT_PLATFORM_SUGGESTIONS.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>
      {visible.map((row, index) => {
        const error = showErrors ? contactRowError(row) : undefined;
        const errorId = `${id}-row-${index}-error`;
        const platformId = index === 0 ? id : `${id}-platform-${index}`;
        return (
          <div key={index} className="flex flex-col gap-1">
            <div className="flex items-start gap-2">
              <Input
                id={platformId}
                list={listId}
                placeholder="เช่น Discord, Line"
                aria-label={`ช่องทางติดต่อ ${index + 1}`}
                maxLength={CONTACT_PLATFORM_MAX}
                autoComplete="off"
                value={row.platform}
                onChange={(e) => update(index, { platform: sanitizeContactPlatform(e.target.value) })}
                aria-invalid={error && !row.platform.trim() ? true : undefined}
                aria-describedby={error ? errorId : aria["aria-describedby"]}
                className="w-32 shrink-0 sm:w-40"
              />
              <Input
                placeholder="ชื่อสำหรับแอด หรือลิงก์"
                aria-label={`ชื่อหรือลิงก์ ${index + 1}`}
                autoComplete="off"
                value={row.value}
                onChange={(e) => update(index, { value: sanitizeContactValue(e.target.value) })}
                aria-invalid={error && !row.value.trim() ? true : undefined}
                aria-describedby={error ? errorId : aria["aria-describedby"]}
                className="min-w-0 flex-1"
              />
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`ลบช่องทางติดต่อ ${index + 1}`}
                className="flex size-11 shrink-0 items-center justify-center rounded-lg text-gray-text hover:bg-gray-bg hover:text-navy focus-visible:outline-2 focus-visible:outline-primary"
              >
                ✕
              </button>
            </div>
            {error ? (
              <p id={errorId} className="text-xs text-danger">
                {error}
              </p>
            ) : null}
          </div>
        );
      })}
      {visible.length < CONTACT_ROWS_MAX ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => onRowsChange([...visible, emptyContactRow()])}
        >
          + เพิ่มช่องทางติดต่อ
        </Button>
      ) : null}
      <input type="hidden" name={name} value={serializeContactInfo(visible)} />
    </div>
  );
}
