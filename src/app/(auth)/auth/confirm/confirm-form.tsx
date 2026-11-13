"use client";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { confirmEmail } from "./actions";
function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="secondary" disabled={pending}>
      {pending ? "Confirming…" : "Continue"}
    </Button>
  );
}
// Email scanners can GET the page without consuming its one-time token.
export function ConfirmForm({
  type,
  token,
}: {
  type: "signup" | "recovery";
  token: string;
}) {
  return (
    <form action={confirmEmail} className="flex flex-col gap-4">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="token_hash" value={token} />
      <Submit />
    </form>
  );
}
