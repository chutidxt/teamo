import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

// หน้าที่เข้าได้โดยไม่ต้อง login
const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password", "/verify-email", "/auth"];

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

//ต่ออายุ session ทุก request และส่งคนที่ยังไม่ login ไปหน้า /login
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  if (!isLoggedIn && !isPublic(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (isLoggedIn && (pathname === "/login" || pathname === "/signup")) {
    const isPrefetch =
      request.headers.get("purpose") === "prefetch" ||
      request.headers.has("next-router-prefetch") ||
      request.headers.has("x-middleware-prefetch");
    if (!isPrefetch) {
      const userId = data?.claims?.sub;
      const [{ data: profile }, { count: skillCount }] = userId
        ? await Promise.all([
            supabase.from("users").select("user_id").eq("user_id", userId).maybeSingle(),
            supabase.from("user_skills").select("skill_id", { count: "exact", head: true }).eq("user_id", userId),
          ])
        : [{ data: null }, { count: 0 }];
      if (!profile || (skillCount ?? 0) === 0) {
        await supabase.auth.signOut();
        return response;
      }
    }
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
