import { AlertIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export function SeatStrip({ maxMembers, filled }: { maxMembers: number; filled: number }) {
  if (maxMembers < 1) {
    return <p className="text-sm text-gray-text">Enter a valid number of team members to start planning positions.</p>;
  }

  const over = filled - maxMembers;
  const full = filled === maxMembers;
  const segments = Math.max(maxMembers, filled);

  return (
    <div className={cn("flex flex-col gap-2", over > 0 && "rounded-xl border border-danger bg-danger/10 p-4")}>
      <p aria-live="polite" className={cn("flex items-center gap-2 text-base font-semibold", over > 0 ? "text-danger" : "text-navy")}>
        {over > 0 && <AlertIcon className="size-5 shrink-0" />}
        {`${filled} of ${maxMembers} members filled`}
      </p>
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: segments }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-2 flex-1 rounded-full",
              i >= maxMembers ? "border-2 border-danger bg-pure-white" : i < filled ? "bg-primary" : "bg-gray-bg",
            )}
          />
        ))}
      </div>
      <p aria-live="polite" className={cn("text-xs", over > 0 ? "font-semibold text-danger" : "text-gray-text")}>
        {over > 0
          ? `Over by ${over}. Raise team members or reduce openings.`
          : full
            ? "Team is full. Raise team members to add more positions."
            : `${maxMembers - filled} ${maxMembers - filled === 1 ? "spot" : "spots"} still open.`}
      </p>
    </div>
  );
}
