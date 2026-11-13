import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { confirmationType, validConfirmationToken } from "@/lib/auth-email";
import { ConfirmForm } from "./confirm-form";
export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};
export default async function ConfirmPage({
  searchParams,
}: PageProps<"/auth/confirm">) {
  const params = await searchParams;
  const type = confirmationType(params.type);
  const token = params.token_hash;
  if (!type || !validConfirmationToken(token)) redirect("/auth/error");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">
        {type === "recovery" ? "Reset your password" : "Confirm your email"}
      </h1>
      <p className="text-gray-text">
        Continue to securely access your Teamo account.
      </p>
      <ConfirmForm type={type} token={token} />
    </div>
  );
}
