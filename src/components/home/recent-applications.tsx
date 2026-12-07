import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { CheckIcon, ChevronRightIcon, ClockIcon, CloseIcon } from "@/components/ui/icons";
import { coverColor } from "@/components/projects/cover-fallback";
import { applicationStatusLabels } from "@/lib/application-display";
import { cn } from "@/lib/cn";

export type RecentApplication = {
  id: string;
  projectId: string;
  title: string;
  imageUrl: string | null;
  position: string;
  status: string;
  when: string;
  feedback: string | null;
};

// Labels come from the shared map so Home matches My applications and the manage board.
const statusBadge: Record<string, { tone: "neutral" | "success" | "danger"; icon: ReactNode }> = {
  PENDING: { tone: "neutral", icon: <ClockIcon className="size-3.5" /> },
  ACCEPTED: { tone: "success", icon: <CheckIcon className="size-3.5" /> },
  REJECTED: { tone: "danger", icon: <CloseIcon className="size-3.5" /> },
};

function initials(title: string) {
  return title.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

export function RecentApplications({ applications }: { applications: RecentApplication[] }) {
  return (
    <ul className="overflow-hidden rounded-2xl border border-border bg-pure-white">
      {applications.map((app) => {
        const badge = statusBadge[app.status] ?? { tone: "neutral" as const, icon: null };
        const label = applicationStatusLabels[app.status] ?? app.status;
        return (
          <li key={app.id} className="border-b border-border last:border-b-0">
            <Link
              href={`/projects/${app.projectId}`}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 transition-colors hover:bg-warm-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:px-5"
            >
              {app.imageUrl ? (
                <img src={app.imageUrl} alt="" loading="lazy" className="size-12 shrink-0 rounded-lg object-cover" />
              ) : (
                <span
                  aria-hidden="true"
                  className={cn("flex size-12 shrink-0 items-center justify-center rounded-lg font-bold", coverColor(app.projectId))}
                >
                  {initials(app.title)}
                </span>
              )}
              <span className="flex min-w-0 flex-[999_1_14rem] flex-col gap-0.5">
                <span className="wrap-break-word font-semibold text-navy">{app.title}</span>
                <span className="wrap-break-word text-sm text-gray-text">
                  {app.position} · {app.when}
                </span>
                {app.status === "REJECTED" && app.feedback && (
                  <span className="wrap-break-word text-sm text-navy">
                    Owner&apos;s feedback: <q>{app.feedback}</q>
                  </span>
                )}
              </span>
              <span className="ml-auto flex items-center gap-2">
                <Badge tone={badge.tone} className="text-[0.8125rem]">
                  {badge.icon}
                  {label}
                </Badge>
                <ChevronRightIcon className="size-5 text-gray-text" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
