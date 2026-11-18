import { createClient } from "@/lib/supabase/server";
import { ButtonLink } from "@/components/ui/button";
import { ResetForm } from "./reset-form";
export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Set a new password</h1>
        <p className="mt-2 text-gray-text">
          Choose a new password for your Teamo account.
        </p>
      </div>
      {user ? (
        <ResetForm />
      ) : (
        <>
          <p role="alert">
            Open a valid password reset link to continue. Your link may have
            expired.
          </p>
          <ButtonLink href="/forgot-password" variant="secondary">
            Request a reset link
          </ButtonLink>
        </>
      )}
    </div>
  );
}
