import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { SUPABASE_KEY, SUPABASE_URL, assertSupabaseEnv } from "./env";

// Supabase สำหรับฝั่ง server: ใช้ใน Server Component, Server Action และ Route Handler
export async function createClient() {
  const cookieStore = await cookies();
  assertSupabaseEnv();

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
        }
      },
    },
  });
}
