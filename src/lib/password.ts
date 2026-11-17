/** กติการหัสผ่าน ใช้ร่วมกันทั้งในฟอร์ม (client) และ Server Action */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;

export function passwordError(password: string, confirm: string): string | undefined {
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)
    return `Use ${PASSWORD_MIN}–${PASSWORD_MAX} characters for your password.`;
  if (password !== confirm) return "Your passwords do not match.";
}
