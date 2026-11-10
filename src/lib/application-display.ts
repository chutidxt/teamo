export const applicationStatusLabels: Record<string, string> = {
  PENDING: "รอพิจารณา",
  ACCEPTED: "ได้รับการตอบรับ",
  REJECTED: "ไม่ได้รับการตอบรับ",
  CANCELLED: "ยกเลิกแล้ว",
};

export const applicationDateFormat = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeZone: "Asia/Bangkok",
});
