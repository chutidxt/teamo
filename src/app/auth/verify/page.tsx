import { cookies } from "next/headers";
import { PENDING_EMAIL } from "@/lib/pending-email";
import { VerificationForm } from "./verification-form";
export default async function VerifyPage() {
  const email = (await cookies()).get(PENDING_EMAIL)?.value ?? "";
  return (
    <VerificationForm
      email={email}
      localMailbox={process.env.AUTH_EMAIL_DELIVERY === "mailpit"}
    />
  );
}
