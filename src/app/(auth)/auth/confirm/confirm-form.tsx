"use client";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { confirmEmail } from "./actions";
// How long to wait for the automatic POST before offering the button.
const FALLBACK_AFTER_MS = 8000;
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
// by itself, so the user sees only "Confirming…" and needs no click. The
// Continue button appears only without JavaScript, or if the POST is slow.
export function ConfirmForm() {
  const form = useRef<HTMLFormElement>(null);
  const sent = useRef(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    form.current?.requestSubmit();
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), FALLBACK_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <form ref={form} action={confirmEmail} className="flex flex-col gap-4">
      {slow ? (
        <>
          <p className="text-gray-text">This is taking longer than usual. Press Continue.</p>
          <Submit />
        </>
      ) : (
        <div className="js-only flex flex-col gap-4">
          <p className="text-gray-text">One moment. You&apos;ll go on automatically.</p>
          <p role="status" className="flex items-center gap-3 font-semibold text-navy">
            <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            Confirming…
          </p>
        </div>
      )}
      <noscript>
        <style>{".js-only{display:none}"}</style>
        <div className="flex flex-col items-start gap-4">
          <p className="text-gray-text">Press Continue to confirm.</p>
          <Button type="submit">Continue</Button>
        </div>
      </noscript>
    </form>
  );
}
