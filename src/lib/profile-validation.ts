/** กติกาข้อมูลโปรไฟล์ ใช้ร่วมกันทั้งในฟอร์ม (client) และ Server Action */

export const STUDENT_ID_LENGTH = 11;

/** ตัวอักษรที่ไม่อนุญาตในชื่อ: ทุกอย่างที่ไม่ใช่ตัวอักษร สระ/วรรณยุกต์ หรือเว้นวรรค */
// ใช้ RegExp constructor เพราะ tsconfig target เป็น ES2017 (regex literal \p{...} ต้อง ES2018)
const NAME_DISALLOWED = new RegExp("[^\\p{L}\\p{M} ]", "gu");
const THAI_DIGITS = "๐๑๒๓๔๕๖๗๘๙";

/** ตัดตัวเลขและอักขระพิเศษออกจากชื่อ */
export function sanitizeName(raw: string) {
  return raw.replace(NAME_DISALLOWED, "");
}

/** เหลือเฉพาะตัวเลข (เลขไทยแปลงเป็นเลขอารบิก) */
export function sanitizeStudentId(raw: string) {
  return raw.replace(/[๐-๙]/g, (d) => String(THAI_DIGITS.indexOf(d))).replace(/\D/g, "");
}

/** ตัดช่องว่างหัวท้ายและช่องว่างซ้อน */
export function tidyName(name: string) {
  return name.trim().replace(/ {2,}/g, " ");
}

export function nameError(name: string, label: string): string | undefined {
  const value = tidyName(name);
  if (!value) return `กรุณากรอก${label}`;
  if (sanitizeName(value) !== value) return `${label}ใส่ได้เฉพาะตัวอักษรเท่านั้น`;
  return undefined;
}

export function studentIdError(id: string): string | undefined {
  if (!id) return "กรุณากรอกรหัสนักศึกษา";
  if (!/^\d+$/.test(id)) return "รหัสนักศึกษาใส่ได้เฉพาะตัวเลขเท่านั้น";
  if (id.length < STUDENT_ID_LENGTH) {
    return `รหัสนักศึกษาต้องมี ${STUDENT_ID_LENGTH} หลัก (ใส่ไป ${id.length} หลัก ขาดอีก ${STUDENT_ID_LENGTH - id.length} หลัก)`;
  }
  if (id.length > STUDENT_ID_LENGTH) {
    return `รหัสนักศึกษาต้องมี ${STUDENT_ID_LENGTH} หลัก (ใส่ไป ${id.length} หลัก เกินมา ${id.length - STUDENT_ID_LENGTH} หลัก)`;
  }
  return undefined;
}
