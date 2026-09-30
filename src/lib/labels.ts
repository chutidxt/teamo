export const statusLabels: Record<string, string> = {
  DRAFT: "ฉบับร่าง",
  OPEN: "เปิดรับทีม",
  FULL: "ทีมครบแล้ว",
  CLOSED: "ปิดรับสมัคร",
  COMPLETED: "เสร็จสิ้น",
  CANCELLED: "ยกเลิกแล้ว",
  PENDING: "รอพิจารณา",
  ACCEPTED: "ได้รับเลือก",
  REJECTED: "ไม่ได้รับเลือก",
  BEGINNER: "เริ่มต้น",
  INTERMEDIATE: "ปานกลาง",
  ADVANCED: "เชี่ยวชาญ",
  GENERAL: "โปรเจกต์ทั่วไป",
  COMPETITION: "การแข่งขัน",
};
export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  }).format(new Date(value));
}
