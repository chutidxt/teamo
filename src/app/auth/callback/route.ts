import { callbackPath } from "@/lib/auth-email";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Microsoft OAuth และลิงก์ PKCE ในอีเมลกลับมาที่นี่
// หน้าหลักจะส่งผู้ใช้ไปทำ onboarding หากยังตั้งค่าไม่ครบ
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  if (searchParams.has("error")) {
    return NextResponse.redirect(`${origin}/login?microsoft=failed`);
  }
  const code = searchParams.get("code");
  const next = callbackPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/auth/error`);
}
