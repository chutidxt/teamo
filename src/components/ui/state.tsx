import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-pure-white px-6 py-12 text-center">
      {icon && (
        <span className="mb-2 flex size-16 items-center justify-center rounded-full bg-soft-peach text-primary [&>svg]:size-8">
          {icon}
        </span>
      )}
      <p className="font-semibold text-navy">{title}</p>
      {description && <p className="max-w-md text-sm text-gray-text">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "กำลังโหลด..." }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-sm text-gray-text">
      <span className="size-4 animate-spin rounded-full border-2 border-border border-t-primary" />
      {label}
    </div>
  );
}
