import { NextRequest, NextResponse } from "next/server";
import { authOrigin, verificationToken } from "@/lib/auth-urls";
export async function GET(request: NextRequest) {
  const hash = request.nextUrl.searchParams.get("token_hash");
  const valid =
    verificationToken(hash) &&
    request.nextUrl.searchParams.get("type") === "email";
  const origin = authOrigin();
  const response = NextResponse.redirect(
    new URL(valid ? "/auth/confirm-email" : "/auth/verification-error", origin),
    303,
  );
  if (valid)
    response.cookies.set("teamo-email-token", hash!, {
      httpOnly: true,
      secure: origin.startsWith("https:"),
      sameSite: "lax",
      path: "/auth",
      maxAge: 600,
    });
  else response.cookies.set("teamo-email-token", "", { path: "/auth", maxAge: 0 });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
