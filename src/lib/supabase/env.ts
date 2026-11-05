// อ่านค่าจาก .env.local (ดู .env.example)
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function assertSupabaseEnv() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error(
      "ยังไม่ได้ตั้งค่า Supabase: คัดลอก .env.example เป็น .env.local แล้วใส่ key จาก `npm run db:status`",
    );
  }
}
