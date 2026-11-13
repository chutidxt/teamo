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

export function toThaiError(error: { message?: string } | null | undefined): string {
  if (!error) return "";
  return MESSAGES[error.message ?? ""] ?? "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";
}

const ENGLISH_MESSAGES: Record<string, string> = {
  EMAIL_DOMAIN_NOT_ALLOWED: "Use your KMUTT university email address.",
  INVALID_EMAIL: "Enter a valid email address.",
  PASSWORD_TOO_SHORT: "Use a password with at least 8 characters.",
  PASSWORD_MISMATCH: "The passwords do not match.",
  INVALID_CREDENTIALS: "The email or password is incorrect.",
  EMAIL_SEND_FAILED: "We could not send the email. Please try again later.",
  EMAIL_CONFIRMATION_DISABLED:
    "Registration is unavailable because email verification is not configured. Please contact the site administrator.",
  EMAIL_RATE_LIMIT: "Please wait a minute before requesting another email.",
  VERIFICATION_FAILED:
    "We could not confirm this link. It may have expired or already been used. Request a new confirmation email.",
  UNAUTHENTICATED: "Log in to continue.",
  PROFILE_REQUIRED: "Complete your profile to continue.",
  FORBIDDEN: "You do not have permission to do this.",
  NOT_FOUND: "This item is unavailable. Refresh this page to try again.",
  VALIDATION_ERROR: "Check your information and try again.",
  PROJECT_NOT_OPEN: "This project is no longer accepting applications.",
  POSITION_NOT_OPEN: "This position is no longer accepting applications.",
  POSITION_FULL: "This position is full. Choose another open position.",
  DEADLINE_PASSED: "The application deadline has passed.",
  ACTIVE_APPLICATION_EXISTS: "You already have an active application for this project. View it in My Applications.",
  PREVIOUSLY_REJECTED: "You were previously declined for this position. Choose a different position.",
};

export function toEnglishError(error: { message?: string } | null | undefined): string {
  if (!error) return "";
  return ENGLISH_MESSAGES[error.message ?? ""] ?? "Something went wrong. Please try again.";
}
