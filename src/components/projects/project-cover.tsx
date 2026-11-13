import { cn } from "@/lib/cn";
import { CoverFallback } from "./cover-fallback";

export function ProjectCover({
  imageUrl,
  ownerName,
  projectId,
  className,
}: {
  imageUrl: string | null | undefined;
  ownerName: string | null | undefined;
  projectId: string | null | undefined;
  className?: string;
}) {
  return (
    <div className={cn("aspect-video w-full overflow-hidden rounded-lg bg-gray-bg", className)}>
      {imageUrl ? (
        <img src={imageUrl} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <CoverFallback ownerName={ownerName} seed={projectId} />
      )}
    </div>
  );
}
