import { cn } from "@/lib/cn";

export function InitialsAvatar({ name, className }: { name: string; className: string }) {
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center", className)}>{initials}</span>;
}
