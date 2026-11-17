/**
 * ช่องทางติดต่อ ใช้ร่วมกันทั้งในฟอร์ม (client) และ Server Action
 *
 * เก็บในคอลัมน์ users.contact_info (varchar 255) เดิม ไม่เพิ่มตาราง
 * รูปแบบ: หนึ่งบรรทัดต่อหนึ่งช่องทาง "ช่องทาง: ชื่อหรือลิงก์" เช่น
 *   Discord: teamo_dev
 *   Line: https://line.me/ti/p/xxxx
 * หน้าที่แสดง contact_info เป็นข้อความหลายบรรทัดจึงอ่านได้ทันทีโดยไม่ต้องแก้
 */

export type ContactRow = { platform: string; value: string; legacy?: boolean };

export const CONTACT_INFO_MAX = 255;
export const CONTACT_ROWS_MAX = 5;
export const CONTACT_PLATFORM_MAX = 30;

const SEPARATOR = ": ";

export const emptyContactRow = (): ContactRow => ({ platform: "", value: "" });

/** ชื่อช่องทางห้ามมี ":" และขึ้นบรรทัดใหม่ เพราะใช้แบ่งข้อมูล */
export function sanitizeContactPlatform(raw: string) {
  return raw.replace(/[:\r\n]/g, "");
}

/** ชื่อ/ลิงก์ห้ามขึ้นบรรทัดใหม่ (ลิงก์มี ":" ได้) */
export function sanitizeContactValue(raw: string) {
  return raw.replace(/[\r\n]/g, "");
}

const isBlank = (row: ContactRow) => !row.platform.trim() && !row.value.trim();

/** แปลงข้อความจากฐานข้อมูลกลับเป็นรายการ (ข้อมูลเก่าที่ไม่มี "ช่องทาง:" จะอยู่ในช่องชื่อ/ลิงก์) */
export function parseContactInfo(text: string | null | undefined): ContactRow[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf(":");
      // "https://..." ไม่ใช่ชื่อช่องทาง
      if (i <= 0 || line.slice(i, i + 3) === "://") return { platform: "", value: line, legacy: true };
      return { platform: line.slice(0, i).trim(), value: line.slice(i + 1).trim() };
    });
}

/** รวมเป็นข้อความสำหรับบันทึก (ข้ามแถวว่าง) */
export function serializeContactInfo(rows: ContactRow[]) {
  return rows
    .filter((row) => !isBlank(row))
    .map((row) => row.legacy && !row.platform.trim()
      ? row.value.trim()
      : `${row.platform.trim()}${SEPARATOR}${row.value.trim()}`)
    .join("\n");
}

export function contactRowError(row: ContactRow): string | undefined {
  if (isBlank(row)) return undefined;
  if (!row.platform.trim() && !row.legacy) return "Enter the contact channel.";
  if (!row.value.trim()) return "Enter your username or link.";
  return undefined;
}

export function contactInfoError(rows: ContactRow[]): string | undefined {
  if (serializeContactInfo(rows).length > CONTACT_INFO_MAX) {
    return `Contact info must be ${CONTACT_INFO_MAX} characters or fewer in total.`;
  }
  return undefined;
}

/** ตรวจข้อความที่ส่งมาจากฟอร์มฝั่ง server */
export function validateContactInfoText(text: string): string | undefined {
  const rows = parseContactInfo(text);
  if (rows.length > CONTACT_ROWS_MAX) return `You can add up to ${CONTACT_ROWS_MAX} contact channels.`;
  for (const row of rows) {
    const error = contactRowError(row);
    if (error) return error;
  }
  return contactInfoError(rows);
}
