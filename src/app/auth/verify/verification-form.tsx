"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { resendConfirmation, type ResendState } from "./actions";

export function VerificationForm({
  email,
  localMailbox,
}: {
  email: string;
  localMailbox: boolean;
}) {
  const [state, action, pending] = useActionState<ResendState, FormData>(
    resendConfirmation,
    {},
  );
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!state.sentAt) return;
    const update = () =>
      setRemaining(
        Math.max(0, Math.ceil((state.sentAt! + 60_000 - Date.now()) / 1000)),
      );
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [state.sentAt]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-navy">One last step</p>
        <h1 className="text-3xl font-bold">Check your university inbox</h1>
        <p className="mt-3 text-sm leading-6 text-gray-text">
          Open Outlook using your KMUTT account and look for the TEAMO
          confirmation email. Follow its link to finish verification.
        </p>
      </div>
      <div className="rounded-xl border border-border bg-pure-white p-4 text-sm leading-6">
        <p>
          Confirmation requires the link sent to your university inbox.
        </p>
        <p className="mt-2 text-gray-text">
          Check Junk or Spam too. If your account already exists, log in
          instead.
        </p>
      </div>
      {localMailbox ? (
        <div role="note" className="rounded-lg bg-soft-peach p-4 text-sm">
          <strong>Local email testing</strong>
          <p className="mt-1">
            Emails are captured in Mailpit, not sent to Outlook.
          </p>
          <a
            href="http://127.0.0.1:55324"
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex min-h-11 items-center font-semibold underline"
          >
            Open test inbox ↗
          </a>
        </div>
      ) : (
        <a
          href="https://outlook.office.com/mail/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white"
        >
          Open Outlook ↗
        </a>
      )}
      <form action={action} className="flex flex-col gap-4">
        <FormError message={state.error} />
        {state.sentAt && (
          <p role="status" className="text-sm text-success">
            If this account needs confirmation, a new email has been requested.
            Check your inbox.
          </p>
        )}
        <Field
          htmlFor="resend-email"
          label="University email"
          hint="Use the address you registered with."
        >
          <Input
            id="resend-email"
            name="email"
            type="email"
            defaultValue={email}
            required
            maxLength={254}
            autoComplete="email"
          />
        </Field>
        <Button
          type="submit"
          variant="outline"
          disabled={pending || remaining > 0}
        >
          {pending
            ? "Requesting email…"
            : remaining > 0
              ? `Request again in ${remaining}s`
              : "Resend confirmation email"}
        </Button>
      </form>
      <div className="flex justify-between text-sm">
        <Link
          href="/signup"
          className="inline-flex min-h-11 items-center underline"
        >
          Use another email
        </Link>
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-semibold underline"
        >
          Back to login
        </Link>
      </div>
    </div>
  );
}
