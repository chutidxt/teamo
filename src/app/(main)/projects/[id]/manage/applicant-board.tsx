"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { PencilIcon, UsersIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/state";
import { applicationStatusLabels } from "@/lib/application-display";
import { cn } from "@/lib/cn";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import { ApplicantProfilePanel } from "./applicant-profile-panel";
import { ApplicantRow, ReviewedRow, type Applicant } from "./applicant-row";

export type BoardPosition = {
  id: string; name: string; required: number; accepted: number; skills: string[];
};

const filters = [
  { value: "PENDING", label: "Pending", counted: true, hint: "Waiting for your decision. Accept or reject them here.", empty: "No one is waiting for your decision" },
  { value: "ACCEPTED", label: "Accepted", counted: true, hint: "Already on your team.", empty: "No accepted applicants yet" },
  { value: "REJECTED", label: "Rejected", counted: true, hint: "Declined. The applicant can see your reason.", empty: "No rejected applicants yet" },
  { value: "ALL", label: "All", counted: false, hint: "Everyone who applied, grouped by position.", empty: "No applicants yet" },
];

export function ApplicantBoard({ projectId, applications, positions, canDecide }: {
  projectId: string; applications: Applicant[]; positions: BoardPosition[]; canDecide: boolean;
}) {
  const [status, setStatus] = useState(canDecide ? "PENDING" : "ALL");
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const { dialog: leaveDialog } = useLeaveGuard({
    dirty: applications.some((applicant) => applicant.status === "PENDING" && Boolean(drafts[applicant.id])),
    href: `/projects/${projectId}`,
    title: "Discard your feedback?",
    description: "Your unsent feedback won't be saved.",
  });
  const changeReason = (id: string, reason: string) => setDrafts((current) => ({ ...current, [id]: reason }));
  const trigger = useRef<HTMLElement | null>(null);
  const previous = useRef(applications);
  const activeFilter = useRef<HTMLButtonElement>(null);

  const matches = (a: Applicant, value = status) => value === "ALL" || a.status === value;
  const count = (value: string) => applications.filter((a) => matches(a, value)).length;
  const current = filters.find((f) => f.value === status) ?? filters[0];
  // With nobody pending, the empty state already says so; a hint telling the owner to decide would contradict it.
  const showHint = !(status === "PENDING" && count("PENDING") === 0);
  const open = applications.find((a) => a.id === openId);
  const visible = positions
    .map((position) => ({ position, rows: applications.filter((a) => a.positionId === position.id && matches(a)) }))
    .filter(({ rows }) => rows.length > 0)
    // Positions that still need people come first (most missing first); full ones go last. Array.sort is stable.
    .sort((a, b) => Math.max(b.position.required - b.position.accepted, 0) - Math.max(a.position.required - a.position.accepted, 0));

  // Return focus to the opener; if it left the list (the applicant was decided), use the active filter.
  const close = useCallback(() => {
    setOpenId(null);
    if (trigger.current?.isConnected) trigger.current.focus();
    else activeFilter.current?.focus();
  }, []);

  useEffect(() => {
    const changed = applications.find((a) => previous.current.some((old) => old.id === a.id && old.status === "PENDING" && old.status !== a.status));
    previous.current = applications;
    if (!changed) return;
    setNotice(`${changed.name}: ${applicationStatusLabels[changed.status] ?? "Status updated"}.`);
    // The row left the filtered list, so its focus target is gone; the open drawer keeps its own focus.
    if (!openId && status !== "ALL" && changed.status !== status) activeFilter.current?.focus();
  }, [applications, openId, status]);

  const openProfile = (id: string, el: HTMLElement) => { trigger.current = el; setOpenId(id); };

  return (
    <div className="flex flex-col gap-4">
      {leaveDialog && createPortal(leaveDialog, document.body)}
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div role="group" aria-label="Filter applicants by status" aria-describedby={showHint ? "status-hint" : undefined} className="flex flex-nowrap gap-1.5 sm:gap-2.5">
            {filters.map((filter) => (
              <button key={filter.value} ref={status === filter.value ? activeFilter : undefined} type="button" aria-pressed={status === filter.value} onClick={() => setStatus(filter.value)}
                className={cn("relative shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-2.5 py-2 text-xs font-semibold after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-5 sm:text-sm",
                  status === filter.value ? "border-navy bg-navy text-pure-white" : "border-border bg-pure-white text-gray-text hover:bg-gray-bg")}>
                {filter.label}{filter.counted ? ` ${count(filter.value)}` : ""}
              </button>
            ))}
          </div>
        </div>
        {showHint && <p id="status-hint" className="mt-2.5 text-sm text-gray-text">{current.hint}</p>}
      </div>
      <p role="status" aria-atomic="true" className="sr-only">{notice}</p>
      {positions.length === 0 ? <EmptyState icon={<UsersIcon />} title="No positions yet" description="Add positions in Edit project to start receiving applications." action={<ButtonLink href={`/projects/${projectId}/edit?from=manage`} variant="outline"><PencilIcon className="size-4" />Go to Edit project</ButtonLink>} />
        : visible.length === 0 ? <EmptyState icon={<UsersIcon />} title={current.empty} description={status === "PENDING" ? "Check Accepted or All to see earlier applicants." : undefined} />
        : visible.map(({ position, rows }) => {
          const remaining = Math.max(position.required - position.accepted, 0);
          const details = [
            ...(position.skills.length ? [`Recommended: ${position.skills.join(", ")}`] : []),
            ...(remaining > 0 && position.required > 1 ? [`${position.accepted} of ${position.required} filled`] : []),
          ];
          return (
            <section key={position.id} aria-labelledby={`pos-${position.id}`} className="overflow-hidden rounded-xl border border-border bg-pure-white">
              <header className="flex items-start justify-between gap-3 p-4 sm:items-center sm:px-5">
                <div className="min-w-0">
                  <h2 id={`pos-${position.id}`} className="wrap-break-word font-semibold">{position.name}</h2>
                  {details.length > 0 && <p className="wrap-break-word text-sm text-gray-text">{details.join(" · ")}</p>}
                </div>
                {remaining === 0 ? <Badge tone="neutral" className="shrink-0">Full</Badge>
                  : canDecide ? <span className="shrink-0 whitespace-nowrap rounded-full border border-primary/40 bg-soft-peach px-3 py-1 text-xs font-semibold text-navy">Needs {remaining} more</span>
                  : <span className="shrink-0 whitespace-nowrap text-sm text-gray-text">{position.accepted} of {position.required} filled</span>}
              </header>
              {remaining === 0 && canDecide && rows.some((a) => a.status === "PENDING") && (
                <p className="border-t border-border bg-gray-bg px-4 py-2.5 text-sm text-slate sm:px-5">This position is full. You can still reject pending applications.</p>
              )}
              <ul>
                {rows.map((applicant) => applicant.status === "PENDING"
                  ? <ApplicantRow key={applicant.id} applicant={applicant} projectId={projectId} canDecide={canDecide} hasSeat={remaining > 0} onOpen={openProfile}
                    reason={drafts[applicant.id] ?? ""} onReasonChange={(reason) => changeReason(applicant.id, reason)} />
                  : <ReviewedRow key={applicant.id} applicant={applicant} onOpen={openProfile} />)}
              </ul>
            </section>
          );
        })}
      {open && !leaveDialog && (() => {
        const position = positions.find((p) => p.id === open.positionId);
        return <ApplicantProfilePanel applicant={open} projectId={projectId} canDecide={canDecide} positionName={position?.name ?? "Position"}
          reason={drafts[open.id] ?? ""} onReasonChange={(reason) => changeReason(open.id, reason)}
          hasSeat={Boolean(position) && position!.required - position!.accepted > 0} onClose={close} />;
      })()}
    </div>
  );
}
