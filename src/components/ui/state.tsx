import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
  title,
  description,
  action,
  icon,
  size = "regular",
  as: Heading = "h2",
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon: ReactNode;
  size?: "regular" | "compact";
  as?: "h2" | "h3";
  className?: string;
}) {
  if (size === "compact") {
    return (
      <div className={cn("flex items-center gap-3 rounded-xl border border-dashed border-border bg-pure-white p-4", className)}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-soft-peach text-primary [&>svg]:size-5">
          {icon}
        </span>
        <div className="min-w-0">
          <Heading className="text-sm font-semibold text-navy">{title}</Heading>
          {description && <p className="text-sm text-gray-text">{description}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-pure-white px-6 py-12 text-center", className)}>
      <span className="mb-2 flex size-16 items-center justify-center rounded-full bg-soft-peach text-primary [&>svg]:size-8">
        {icon}
      </span>
      <Heading className="font-semibold text-navy">{title}</Heading>
      {description && <p className="max-w-md text-sm text-gray-text">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-sm text-gray-text">
      <span className="size-4 animate-spin rounded-full border-2 border-border border-t-primary" />
      {label}
    </div>
  );
}
