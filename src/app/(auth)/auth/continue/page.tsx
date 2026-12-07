import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { pendingConfirmation } from "@/lib/auth-confirmation";
import { ConfirmForm } from "../confirm/confirm-form";

export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};
export default async function ContinuePage() {
  const pending = await pendingConfirmation();
  if (!pending) redirect("/auth/error");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">
        {pending.type === "recovery"
          ? "Reset your password"
          : "Confirm your email"}
      </h1>
      <p className="text-gray-text">
        Confirming your Teamo account. If nothing happens, press Continue.
      </p>
      <ConfirmForm />
    </div>
  );
}
