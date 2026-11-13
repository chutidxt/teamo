"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { logIn, type FormState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    logIn,
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormError message={state.error} />
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="name@kmutt.ac.th"
          autoComplete="email"
          required
        />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>
      <Link
        href="/forgot-password"
        className="self-end text-xs text-gray-text underline"
      >
        Forgot Password?
      </Link>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </Button>
      <p className="text-center text-sm text-gray-text">
        New to TEAMO?{" "}
        <Link href="/signup" className="font-semibold text-navy underline">
          Sign up
        </Link>
      </p>
    </form>
  );
}
