import { Sprout } from "lucide-react";
export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-card rounded-xl border border-dashed p-10 text-center">
      <Sprout className="text-primary mx-auto mb-4 size-8" />
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="text-muted-foreground mx-auto mt-2 max-w-md text-sm leading-7">
        {children}
      </div>
    </div>
  );
}
