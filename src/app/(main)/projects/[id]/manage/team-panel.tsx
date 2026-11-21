"use client";

import { useCallback, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { UsersIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/state";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { ApplicantProfilePanel } from "./applicant-profile-panel";
import type { Applicant } from "./applicant-row";
import { TeamSummary, type OpenSeat } from "./team-summary";

export type TeamMember = { id: string; name: string; positionName: string; department: string | null; imageUrl: string | null; isOwner: boolean };

export function TeamPanel({ projectId, members, maxMembers, needs, applicants }: {
  projectId: string; members: TeamMember[]; maxMembers: number; needs: OpenSeat[]; applicants: Applicant[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const byId = new Map(applicants.map((a) => [a.id, a]));
  const open = openId ? byId.get(openId) : undefined;
  const openMember = members.find((m) => m.id === openId);
  const close = useCallback(() => { setOpenId(null); trigger.current?.focus(); }, []);

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:items-start lg:gap-4">
      <TeamSummary members={members.length} maxMembers={maxMembers} needs={needs} className="lg:sticky lg:top-4 lg:col-start-2 lg:row-start-1" />
      {members.length === 0 ? <EmptyState size="compact" icon={<UsersIcon />} title="No team members yet" description="Accepted applicants will appear here." className="lg:col-start-1 lg:row-start-1" /> : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-pure-white lg:col-start-1 lg:row-start-1">
          {members.map((member) => {
            const profile = member.isOwner ? undefined : byId.get(member.id);
            const content = (
              <>
                {member.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- user-supplied profile URL
                  <img src={member.imageUrl} alt="" className="size-10 flex-none rounded-full object-cover" />
                ) : <InitialsAvatar name={member.name} className="size-10 rounded-full bg-soft-peach text-sm font-bold" />}
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold"><span className="wrap-break-word">{member.name}</span>{member.isOwner && <Badge tone="brand">Owner</Badge>}</span>
                  <span className="block wrap-break-word text-sm text-gray-text">{member.positionName}{member.department ? ` · ${member.department}` : ""}</span>
                </span>
                {profile && (
                  <span className="flex items-center gap-1 text-sm text-gray-text">
                    <span className="hidden sm:inline">View profile</span>
                    <span aria-hidden="true" className="text-lg leading-none">›</span>
                  </span>
                )}
              </>
            );
            return (
              <li key={member.id}>
                {profile ? (
                  <button type="button" aria-label={`View ${member.name}'s profile`}
                    onClick={(event) => { trigger.current = event.currentTarget; setOpenId(member.id); }}
                    className="flex min-h-14 w-full cursor-pointer items-center gap-3 p-4 text-left hover:bg-gray-bg focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary">
                    {content}
                  </button>
                ) : <div className="flex min-h-14 items-center gap-3 p-4">{content}</div>}
              </li>
            );
          })}
        </ul>
      )}
      {open && openMember && (
        <ApplicantProfilePanel applicant={open} projectId={projectId} canDecide={false} hasSeat={false} positionName={openMember.positionName} onClose={close} reason="" onReasonChange={() => {}} />
      )}
    </div>
  );
}
