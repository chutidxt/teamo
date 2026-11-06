// แปลงรหัส error จากฐานข้อมูลเป็นข้อความภาษาไทย (ตาราง "รหัส error" ใน docs/data-contract.md)

const MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: "กรุณาเข้าสู่ระบบ",
  PROFILE_REQUIRED: "กรุณากรอกโปรไฟล์ก่อน",
  FORBIDDEN: "คุณไม่มีสิทธิ์ทำรายการนี้",
  NOT_FOUND: "ไม่พบข้อมูล",
  VALIDATION_ERROR: "กรุณาตรวจสอบข้อมูลอีกครั้ง",
  PROJECT_NOT_OPEN: "โปรเจกต์นี้ปิดรับแล้ว",
  POSITION_NOT_OPEN: "ตำแหน่งนี้ปิดรับแล้ว",
  POSITION_FULL: "ตำแหน่งนี้รับครบแล้ว",
  DEADLINE_PASSED: "หมดเวลารับสมัครแล้ว",
  ACTIVE_APPLICATION_EXISTS: "คุณสมัครโปรเจกต์นี้อยู่แล้ว",
  PREVIOUSLY_REJECTED: "คุณเคยสมัครตำแหน่งนี้แล้ว ลองสมัครตำแหน่งอื่นดูนะ",
  APPLICATION_NOT_PENDING: "ใบสมัครนี้ถูกดำเนินการไปแล้ว",
  CAPACITY_EXCEEDED: "จำนวนรับรวมเกินจำนวนสมาชิกสูงสุด",
  REQUIRED_BELOW_ACCEPTED: "ลดจำนวนรับให้น้อยกว่าคนที่รับเข้าทีมแล้วไม่ได้",
  EMAIL_DOMAIN_NOT_ALLOWED: "ใช้ได้เฉพาะอีเมลนักศึกษา มจธ.",
};

/** รับ error จาก supabase แล้วคืนข้อความภาษาไทยที่แสดงให้ผู้ใช้เห็นได้ */
export function toThaiError(error: { message?: string } | null | undefined): string {
  if (!error) return "";
  return MESSAGES[error.message ?? ""] ?? "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";
}
