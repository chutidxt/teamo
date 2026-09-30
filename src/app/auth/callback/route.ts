import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) {
    const db = await createClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error)
      return new NextResponse(null, {
        status: 303,
        headers: { Location: "/profile/edit" },
      });
  }
  return new NextResponse(null, {
    status: 303,
    headers: { Location: "/login?error=confirmation" },
  });
}
