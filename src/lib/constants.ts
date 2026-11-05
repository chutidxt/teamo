// โดเมนอีเมลที่สมัครได้
export const ALLOWED_EMAIL_DOMAINS = ["kmutt.ac.th", "mail.kmutt.ac.th"];

export function isAllowedEmail(email: string) {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return ALLOWED_EMAIL_DOMAINS.includes(domain);
}
