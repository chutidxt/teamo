"use client";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { Button } from "./button";

export function SubmitButton({
  children,
  disabled = false,
  variant = "default",
}: {
  children: React.ReactNode;
  disabled?: boolean;
  variant?: "default" | "outline" | "secondary";
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant={variant}
      disabled={pending || disabled}
      aria-busy={pending}
    >
      {pending && <LoaderCircle className="size-4 animate-spin" />}
      {pending ? "กำลังดำเนินการ…" : children}
    </Button>
  );
}
