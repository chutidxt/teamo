import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

// Inline text link used in the footer of the auth pages.
export function AuthLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn("rounded-sm underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", className)}
      {...props}
    />
  );
}
