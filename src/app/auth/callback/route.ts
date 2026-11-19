import { callbackPath } from "@/lib/auth-email";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// ลิงก์ในอีเมล (ยืนยันอีเมล / ตั้งรหัสผ่านใหม่) พากลับมาที่นี่
// ส่งต่อไปหน้าใน ?next= เช่น /auth/callback?next=/reset-password (ค่าเริ่มต้น /onboarding)
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  if (searchParams.has("error")) {
    return NextResponse.redirect(`${origin}/login?microsoft=failed`);
  }
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "";
  const next = callbackPath(nextParam);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/auth/error`);
}
