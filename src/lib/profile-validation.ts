/** กติกาข้อมูลโปรไฟล์ ใช้ร่วมกันทั้งในฟอร์ม (client) และ Server Action */

export const STUDENT_ID_LENGTH = 11;
export const NAME_MAX = 100;
export const BIO_MAX = 500;
export const BIO_TOO_LONG = `Keep your bio to ${BIO_MAX} characters or fewer.`;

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

/** ช่องค้นหาภาควิชา: เหลือเฉพาะตัวอักษร สระ/วรรณยุกต์ และเว้นวรรค (กติกาเดียวกับชื่อ) */
export const sanitizeLetters = sanitizeName;

/** ตัดช่องว่างหัวท้ายและช่องว่างซ้อน */
export function tidyName(name: string) {
  return name.trim().replace(/ {2,}/g, " ");
}

/** label คือชื่อช่องแบบตัวพิมพ์เล็ก เช่น "first name" */
export function nameError(name: string, label: string): string | undefined {
  const value = tidyName(name);
  if (!value) return `Enter your ${label}.`;
  if (sanitizeName(value) !== value) return `Your ${label} can only contain letters.`;
  if (value.length > NAME_MAX) return `Keep your ${label} under ${NAME_MAX} characters.`;
  return undefined;
}

export function studentIdError(id: string): string | undefined {
  if (!id) return "Enter your student ID.";
  if (!/^\d+$/.test(id)) return "Student ID can only contain numbers.";
  if (id.length !== STUDENT_ID_LENGTH) return `Student ID must be ${STUDENT_ID_LENGTH} digits.`;
  return undefined;
}
