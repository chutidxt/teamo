const DAY_MS = 24 * 60 * 60 * 1000;

const bangkokDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Bangkok",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** วันที่ปัจจุบันตามเวลาไทยในรูป `YYYY-MM-DD` (ตรงกับ `bangkok_today()` ในฐานข้อมูล) */
export function bangkokToday(now: Date = new Date()) {
  return bangkokDate.format(now);
}

/** จำนวนวันจากวันนี้ (เวลาไทย) ถึง `deadline` (`YYYY-MM-DD`) */
export function daysUntil(deadline: string, today: string = bangkokToday()) {
  return Math.round((Date.parse(`${deadline}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
}

/** นับถอยหลังเป็นวันได้ถึงกี่วัน หลังจากนั้นแสดงเป็นวันที่ (เดือนยาวไม่เท่ากัน จึงไม่แปลงเป็นเดือน) */
export const CLOSES_COUNTDOWN_DAYS = 14;

const closesDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const closesDateWithYear = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** ข้อความวันปิดรับสำหรับโปรเจกต์ที่ยังเปิดรับ หรือ null ถ้าไม่มี deadline */
export function closesLabel(deadline: string | null, today: string = bangkokToday()) {
  if (!deadline) return null;
  const days = daysUntil(deadline, today);
  if (days <= 0) return "Closes today";
  if (days === 1) return "Closes tomorrow";
  if (days <= CLOSES_COUNTDOWN_DAYS) return `Closes in ${days} days`;
  const format = deadline.slice(0, 4) === today.slice(0, 4) ? closesDate : closesDateWithYear;
  return `Closes ${format.format(new Date(`${deadline}T00:00:00Z`))}`;
}

/** เช่น "3 hours ago", "yesterday", "2 weeks ago" */
export function timeAgo(iso: string, now: Date = new Date()) {
  const seconds = Math.round((Date.parse(iso) - now.getTime()) / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 365 * 24 * 3600],
    ["month", 30 * 24 * 3600],
    ["week", 7 * 24 * 3600],
    ["day", 24 * 3600],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return relative.format(Math.trunc(seconds / size), unit);
  }
  return "just now";
}
