import type { ReactNode } from "react";

export function PageHeader({ headingId, title, description, children }: {
  headingId: string; title: string; description: string; children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 id={headingId} className="text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
        <p className="mt-3 text-gray-text">{description}</p>
      </div>
      {children}
    </header>
  );
}
