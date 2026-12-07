"use client";
import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { confirmEmail } from "./actions";
function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Confirming…" : "Continue"}
    </Button>
  );
}
// Email scanners can GET the page without consuming its one-time token: only
// the POST below consumes it. A real browser running JavaScript sends that POST
// by itself, so the user needs no extra click. The button stays as a fallback.
export function ConfirmForm() {
  const form = useRef<HTMLFormElement>(null);
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    form.current?.requestSubmit();
  }, []);
  return (
    <form ref={form} action={confirmEmail} className="flex flex-col gap-4">
      <Submit />
    </form>
  );
}
