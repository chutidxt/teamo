"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { signUp, type SignUpState } from "./actions";

export function SignUpForm() {
  const [state, action, pending] = useActionState<SignUpState, FormData>(
    signUp,
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormError message={state.error} />
      <Field
        label="Email"
        htmlFor="email"
        hint="Use your KMUTT email. Open the confirmation email in Outlook."
      >
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="name.surname@kmutt.ac.th"
          autoComplete="email"
          required
        />
      </Field>
      <Field label="Password" htmlFor="password" hint="At least 8 characters">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>
      <Field label="Confirm Password" htmlFor="confirm">
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
        />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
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
