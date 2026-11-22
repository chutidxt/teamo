"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/ui/user-avatar";
import { applicationDateFormat, applicationStatusLabels } from "@/lib/application-display";
import { ConfirmDecision, DecisionButtons, type Decision } from "./decision-form";

export type Applicant = {
  id: string; positionId: string; status: string; appliedAt: string; acceptedAt: string | null;
  name: string; department: string | null; message: string | null; bio: string | null;
  contact: string | null; feedback: string | null; skills: { name: string; level: string }[];
  matched: string[]; recommended: string[]; recommendedCount: number; imageUrl: string | null;
};

export const statusTone = (status: string) => status === "ACCEPTED" ? "success" : status === "REJECTED" || status === "CANCELLED" ? "danger" : "neutral";

export function ApplicantRow({ applicant, projectId, canDecide, hasSeat, onOpen, reason, onReasonChange }: {
  applicant: Applicant; projectId: string; canDecide: boolean; hasSeat: boolean; onOpen: (id: string, trigger: HTMLElement) => void;
  reason: string; onReasonChange: (reason: string) => void;
}) {
  const [decision, setDecision] = useState<Decision | null>(null);
  const showMatch = applicant.recommendedCount > 0;
  const others = Math.max(applicant.skills.length - applicant.matched.length, 0);

  return (
    <li className="border-t border-border">
      <button
        type="button" aria-label={`View ${applicant.name}'s profile`}
        onClick={(event) => onOpen(applicant.id, event.currentTarget)}
        className="group grid min-h-14 w-full cursor-pointer grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 pt-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:px-5"
      >
        <UserAvatar name={applicant.name} imageUrl={applicant.imageUrl} className="size-10 rounded-full bg-soft-peach text-sm font-bold" />
        <span className="min-w-0">
          <span className="block wrap-break-word font-semibold group-hover:underline">{applicant.name}</span>
          <span className="block wrap-break-word text-sm text-gray-text">
            {applicant.department ? `${applicant.department} · ` : ""}Applied <time dateTime={applicant.appliedAt}>{applicationDateFormat.format(new Date(applicant.appliedAt))}</time>
          </span>
        </span>
        <span className="flex items-center gap-1 text-sm text-gray-text">
          <span className="hidden sm:inline">View profile</span>
          <span aria-hidden="true" className="text-lg leading-none">›</span>
        </span>
      </button>
      <div className="mx-4 mt-3 border-l-[3px] border-primary/30 pl-3 sm:ml-[4.75rem] sm:mr-5">
        <p className="text-xs font-semibold text-gray-text">Introduction</p>
        <p className="line-clamp-2 wrap-break-word text-sm leading-6">{applicant.message || <span className="text-gray-text">No introduction provided.</span>}</p>
      </div>
      <div className="flex flex-col gap-3 px-4 pb-4 pt-3 sm:flex-row sm:items-center sm:justify-between sm:pl-[4.75rem] sm:pr-5">
        {showMatch ? (
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="text-gray-text">{applicant.matched.length}/{applicant.recommendedCount} matching skills</span>
            {applicant.matched.map((skill) => <Badge key={skill} tone="success" className="rounded-md px-2 py-0.5 font-medium">{skill}</Badge>)}
            {others > 0 && <span className="text-gray-text">· {others} other {others === 1 ? "skill" : "skills"}</span>}
          </div>
        ) : <span />}
        {canDecide && decision === null && <DecisionButtons hasSeat={hasSeat} onChoose={setDecision} />}
      </div>
      {decision && <ConfirmDecision projectId={projectId} applicationId={applicant.id} decision={decision} name={applicant.name} onBack={() => setDecision(null)} reason={reason} onReasonChange={onReasonChange} />}
    </li>
  );
}

export function ReviewedRow({ applicant, onOpen }: { applicant: Applicant; onOpen: (id: string, trigger: HTMLElement) => void }) {
  return (
    <li className="border-t border-border">
      <button type="button" aria-label={`View ${applicant.name}'s profile`} onClick={(event) => onOpen(applicant.id, event.currentTarget)}
        className="group/row flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left text-sm hover:bg-gray-bg focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:px-5">
        <span className="min-w-0 wrap-break-word"><span className="font-semibold">{applicant.name}</span> <span className="whitespace-nowrap text-gray-text">· {applicationDateFormat.format(new Date(applicant.appliedAt))}</span></span>
        <span className="flex shrink-0 items-center gap-2">
          <Badge tone={statusTone(applicant.status)}>{applicationStatusLabels[applicant.status] ?? "Status"}</Badge>
          <span aria-hidden="true" className="text-lg leading-none text-gray-text transition-colors group-hover/row:text-navy">›</span>
        </span>
      </button>
    </li>
  );
}
