import { cn } from "@/lib/cn";
import { InitialsAvatar } from "./initials-avatar";

/** A person's profile photo, or their initials when they have none. Decorative: the name is always shown next to it. */
export function UserAvatar({ name, imageUrl, className }: { name: string; imageUrl?: string | null; className: string }) {
  if (!imageUrl) return <InitialsAvatar name={name} className={className} />;
  // eslint-disable-next-line @next/next/no-img-element -- user-supplied profile URL
  return <img src={imageUrl} alt="" loading="lazy" className={cn(className, "shrink-0 object-cover")} />;
}
