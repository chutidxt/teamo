"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function cancelApplication(applicationId: string, _previousError: string | null): Promise<string | null> {
  await requireUser();

  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(applicationId)) {
    return "Application not found. Refresh this page and try again.";
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_application", { p_application_id: applicationId });
  if (error) {
    if (error.message === "APPLICATION_NOT_PENDING") return "This application has already been processed. Refresh to see its latest status.";
    if (error.message === "NOT_FOUND" || error.message === "FORBIDDEN") return "Application not found or you do not have permission to cancel it.";
    return "Could not cancel your application. Please try again.";
  }

  revalidatePath("/applications");
  return null;
}
