import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { confirmEmail } from "./actions";
export default async function ConfirmEmailPage() {
  if (!(await cookies()).has("teamo-email-token"))
    redirect("/auth/verification-error");
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-navy">
          Welcome to TEAMO
        </p>
        <h1 className="text-3xl font-bold">Confirm your university email</h1>
        <p className="mt-3 text-sm leading-6 text-gray-text">
          Choose Continue to verify the email address linked to this request and
          sign in.
        </p>
      </div>
      <form action={confirmEmail}>
        <Button type="submit" variant="secondary" className="w-full">
          Confirm email and continue
        </Button>
      </form>
      <p className="text-xs leading-5 text-gray-text">
        This extra confirmation keeps automated email security scans from using
        your link before you open it.
      </p>
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center text-sm underline"
      >
        I did not request this — back to login
      </Link>
    </div>
  );
}
