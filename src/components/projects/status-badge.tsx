import { Badge } from "@/components/ui/badge";
import { BanIcon, CheckIcon, UsersIcon } from "@/components/ui/icons";
import type { ProjectStatusKind } from "@/lib/project-display";

// One look per project status so the states can be told apart at a glance. Color is never the only cue:
// every ended state also carries an icon.
export function ProjectStatusBadge({ kind, label, className }: { kind: ProjectStatusKind; label: string; className?: string }) {
  const icon = "size-3.5";
  switch (kind) {
    case "recruiting": return <Badge tone="success" className={className}>{label}</Badge>;
    case "completed": return <Badge tone="dark" className={className}><CheckIcon className={icon} />{label}</Badge>;
    case "cancelled": return <Badge tone="danger" className={className}><BanIcon className={icon} />{label}</Badge>;
    case "closed": return label === "All positions filled"
      ? <Badge tone="successOutline" className={className}><UsersIcon className={icon} />{label}</Badge>
      : <Badge tone="neutral" className={className}>{label}</Badge>;
    default: return <Badge tone="neutral" className={className}>{label}</Badge>;
  }
}
