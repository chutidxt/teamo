import { NextRequest, NextResponse } from "next/server";
import {
  appUrl,
  confirmationType,
  validConfirmationToken,
} from "@/lib/auth-email";
import { CONFIRMATION_COOKIE } from "@/lib/auth-confirmation";

export async function GET(request: NextRequest) {
  const type = confirmationType(request.nextUrl.searchParams.get("type"));
  const token = request.nextUrl.searchParams.get("token_hash");
  const valid = Boolean(type && validConfirmationToken(token));
  const origin = appUrl();
  const response = NextResponse.redirect(
    new URL(valid ? "/auth/continue" : "/auth/error", origin),
    303,
  );
  response.cookies.set(
    CONFIRMATION_COOKIE,
    valid ? JSON.stringify({ type, token }) : "",
    {
      httpOnly: true,
      secure: origin.startsWith("https:"),
      sameSite: "lax",
      path: "/auth",
      maxAge: valid ? 600 : 0,
    },
  );
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
