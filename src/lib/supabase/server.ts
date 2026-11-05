import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { SUPABASE_KEY, SUPABASE_URL, assertSupabaseEnv } from "./env";

// Supabase สำหรับฝั่ง server: ใช้ใน Server Component, Server Action และ Route Handler
export async function createClient() {
  assertSupabaseEnv();
  const cookieStore = await cookies();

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
          // Server Component เขียน cookie ไม่ได้ ไม่เป็นไร เพราะ proxy.ts ต่ออายุ session ให้แล้ว
        }
      },
    },
  });
}
