"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { toThaiError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export async function cancelApplication(applicationId: string, _previousError: string | null): Promise<string | null> {
  await requireUser();

  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(applicationId)) {
    return "ไม่พบใบสมัคร กรุณารีเฟรชหน้าแล้วลองอีกครั้ง";
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_application", { p_application_id: applicationId });
  if (error) return toThaiError(error);

  revalidatePath("/applications");
  return null;
}
