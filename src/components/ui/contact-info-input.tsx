"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import {
  CONTACT_PLATFORM_MAX,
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
      {visible.map((row, index) => {
        const error = showErrors ? contactRowError(row) : undefined;
        const errorId = `${id}-row-${index}-error`;
        const platformId = index === 0 ? id : `${id}-platform-${index}`;
        return (
          <div key={index} className="flex flex-col gap-1">
            {/* มือถือ: [ช่องทาง][✕] แล้ว [ชื่อ/ลิงก์] เต็มบรรทัด และมีกรอบรวมให้รู้ว่าเป็นคู่เดียวกัน
                ตั้งแต่ sm: [ช่องทาง][ชื่อ/ลิงก์][✕] บรรทัดเดียว (ลำดับ Tab ยังเป็น ช่องทาง → ชื่อ/ลิงก์ → ✕) */}
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-xl border border-border p-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:border-0 sm:p-0">
              <Input
                id={platformId}
                placeholder="e.g. Discord"
                aria-label={`Contact channel ${index + 1}`}
                maxLength={CONTACT_PLATFORM_MAX}
                autoComplete="off"
                value={row.platform}
                onChange={(e) => update(index, { platform: sanitizeContactPlatform(e.target.value) })}
                aria-invalid={error && !row.platform.trim() ? true : undefined}
                aria-describedby={error ? errorId : aria["aria-describedby"]}
                className="min-w-0"
              />
              <Input
                placeholder="e.g. https://discord.gg/abc123"
                aria-label={`Username or link ${index + 1}`}
                autoComplete="off"
                value={row.value}
                onChange={(e) => update(index, { value: sanitizeContactValue(e.target.value) })}
                aria-invalid={error && !row.value.trim() ? true : undefined}
                aria-describedby={error ? errorId : aria["aria-describedby"]}
                className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1"
              />
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`Remove contact channel ${index + 1}`}
                className="col-start-2 row-start-1 flex size-11 items-center justify-center rounded-lg sm:col-start-3 text-gray-text hover:bg-gray-bg hover:text-navy focus-visible:outline-2 focus-visible:outline-primary"
              >
                ✕
              </button>
            </div>
            {error ? (
              <p id={errorId} role="alert" className="text-xs font-semibold text-danger">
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
          className="self-start"
          onClick={() => onRowsChange([...visible, emptyContactRow()])}
        >
          + Add contact
        </Button>
      ) : null}
      <input type="hidden" name={name} value={serializeContactInfo(visible)} />
    </div>
  );
}
