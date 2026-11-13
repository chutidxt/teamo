import Link from "next/link";
import { toEnglishError } from "@/lib/errors";
export default function VerificationErrorPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Let’s get you a new link</h1>
      <p role="alert" className="text-sm leading-6 text-gray-text">
        {toEnglishError({ message: "VERIFICATION_FAILED" })}
      </p>
      <Link
        href="/auth/verify"
        className="inline-flex min-h-12 items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white"
      >
        Request a new confirmation email
      </Link>
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center text-sm underline"
      >
        Already confirmed? Log in
      </Link>
    </div>
  );
}
