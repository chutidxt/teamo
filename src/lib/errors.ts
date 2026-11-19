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
  CAPACITY_EXCEEDED: "Your team is bigger than the max size. Raise max members or remove an opening.",
  REQUIRED_BELOW_ACCEPTED: "A position can't have fewer openings than the people already accepted into it.",
  EMAIL_DOMAIN_NOT_ALLOWED: "Only KMUTT student email addresses can sign up.",
  PROJECT_FINAL: "This project has ended, so it can no longer be changed.",
  EVENT_PASSED: "The event date has passed. Pick a new one in Edit project to reopen applications.",
  POSITIONS_FULL: "All positions are filled. Add openings in Edit project to reopen applications.",
  POSITION_HAS_APPLICATIONS: "A position that already has applications can't be removed. Refresh this page to see the latest positions.",
};

export function toEnglishError(error: { message?: string } | null | undefined): string {
  if (!error) return "";
  return ENGLISH_MESSAGES[error.message ?? ""] ?? "Something went wrong. Please try again.";
}

/** Safe Auth messages; never expose provider responses. */
export function authError(error: { code?: string; message?: string }): string {
 if (error.message === "EMAIL_DOMAIN_NOT_ALLOWED") return "Use your KMUTT student email address.";
 switch (error.code) {
  case "oauth_failed": return "Microsoft sign-in was canceled or could not be completed. Try again with your KMUTT account.";
  case "email_not_confirmed": return "Confirm your email before logging in. Request a new confirmation link below.";
  case "over_email_send_rate_limit": case "over_request_rate_limit": return "Too many attempts. Please wait before trying again.";
  case "same_password": return "Choose a password different from your current password.";
  case "weak_password": return "Choose a stronger password with at least 8 characters.";
  case "user_already_exists": return "Unable to sign up. Try logging in or resetting your password.";
  case "invalid_credentials": return "Incorrect email or password. Please check your details and try again.";
  default: return "We could not complete this request. Please try again later.";
 }
}
