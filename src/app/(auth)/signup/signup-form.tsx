"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FormError, Input } from "@/components/ui/field";
import { signUp, type SignUpState } from "./actions";

export function SignUpForm() {
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUp, {});

  if (state.sentTo) {
    return (
      <Card className="flex flex-col gap-2">
        <p className="font-semibold" role="status">Check your email</p>
        <p className="text-sm text-gray-text">If this address can be registered, a confirmation link will be sent to <strong>{state.sentTo}</strong>. Check your inbox and junk folder.</p>
        <Link href="/verify-email" className="text-sm underline">Resend confirmation email</Link>
        <Link href="/login" className="text-sm underline">Back to log in</Link>
      </Card>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormError message={state.error} />
      <Field label="Email" htmlFor="email" hint="Use your KMUTT student email.">
        <Input id="email" name="email" type="email" placeholder="name.surname@kmutt.ac.th" autoComplete="email" required />
      </Field>
      <Field label="Password" htmlFor="password" hint="Use 8–128 characters. Choose a password for Teamo.">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
      </Field>
      <Field label="Confirm Password" htmlFor="confirm">
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Signing up…" : "Continue"}
      </Button>
      <p className="text-center text-sm text-gray-text">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-navy underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
