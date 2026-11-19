import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { cn } from "@/lib/cn";

const PALETTE = [
  "bg-cover-1-bg text-cover-1-fg",
  "bg-cover-2-bg text-cover-2-fg",
  "bg-cover-3-bg text-cover-3-fg",
  "bg-cover-4-bg text-cover-4-fg",
  "bg-cover-5-bg text-cover-5-fg",
  "bg-cover-6-bg text-cover-6-fg",
] as const;

export function coverColor(seed: string): string {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

export function CoverFallback({
  title,
  seed,
  className,
}: {
  title: string | null | undefined;
  seed: string | null | undefined;
  className?: string;
}) {
  const name = title?.replace(/^\[DEMO\]\s*/i, "").trim();
  return (
    <InitialsAvatar
      name={name || "?"}
      className={cn(
        "size-full text-4xl font-bold tracking-wide",
        name && seed ? coverColor(seed) : "bg-gray-bg text-gray-text",
        className,
      )}
    />
  );
}
