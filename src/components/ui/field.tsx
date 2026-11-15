import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-lg border border-border bg-pure-white px-4 py-3 text-sm text-navy placeholder:text-gray-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-bg aria-invalid:border-danger aria-invalid:focus:ring-danger/20";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  mark,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  mark?: "required" | "optional";
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-navy">
        {label}
        {mark === "required" && (
          <>
            <span aria-hidden="true" className="ml-0.5 text-danger">
              *
            </span>
            <span className="sr-only"> (required)</span>
          </>
        )}
        {mark === "optional" && <span className="ml-1 font-normal text-gray-text">(optional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-xs font-semibold text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-gray-text">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-28", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, "teamo-select min-h-12 cursor-pointer rounded-xl disabled:cursor-not-allowed", className)} {...props} />;
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}
