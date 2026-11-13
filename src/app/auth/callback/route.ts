import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { authOrigin } from "@/lib/auth-urls";

// ลิงก์ในอีเมล (ยืนยันอีเมล / ตั้งรหัสผ่านใหม่) พากลับมาที่นี่
// ส่งต่อไปหน้าใน ?next= เช่น /auth/callback?next=/reset-password (ค่าเริ่มต้น /onboarding)
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = authOrigin();
  // New confirmation emails are safe to open in another browser; GET never consumes the token.
  if (searchParams.has("token_hash")) {
    const target = new URL("/auth/confirm", origin);
    target.searchParams.set("token_hash", searchParams.get("token_hash") ?? "");
    target.searchParams.set("type", searchParams.get("type") ?? "");
    const response = NextResponse.redirect(target);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "";
  const next = ["/onboarding", "/reset-password"].includes(nextParam)
    ? nextParam
    : "/onboarding";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login`);
}
