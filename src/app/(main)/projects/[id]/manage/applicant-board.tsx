"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/state";
import { applicationDateFormat, applicationStatusLabels } from "@/lib/application-display";
import { DecisionForm } from "./decision-form";

type Applicant = {
  id: string; positionId: string; status: string; appliedAt: string; acceptedAt: string | null;
  name: string; department: string | null; message: string | null; bio: string | null;
  contact: string | null; feedback: string | null; skills: { name: string; level: string }[];
};
type Position = { project_position_id: string | null; position_name: string | null; remaining_count: number | null };
const statuses = ["All", "PENDING", "ACCEPTED", "REJECTED", "CANCELLED"];

export function ApplicantBoard({ projectId, applications, positions, canDecide }: {
  projectId: string; applications: Applicant[]; positions: Position[]; canDecide: boolean;
}) {
  const [status, setStatus] = useState("All");
  const [positionId, setPositionId] = useState("All");
  const [notice, setNotice] = useState("");
  const positionInput = useId();
  const positionSelect = useRef<HTMLSelectElement>(null);
  const activeFilter = useRef<HTMLButtonElement>(null);
  const previous = useRef(applications);
  const forPosition = applications.filter((applicant) => positionId === "All" || applicant.positionId === positionId);
  const visible = forPosition.filter((applicant) => status === "All" || applicant.status === status);
  const pending = applications.filter((applicant) => applicant.status === "PENDING").length;
  const selectedPosition = positions.find((position) => position.project_position_id === positionId);

  useEffect(() => {
    const changed = applications.find((applicant) => previous.current.some((old) => old.id === applicant.id && old.status === "PENDING" && old.status !== applicant.status));
    previous.current = applications;
    if (!changed) return;
    setNotice(`${changed.name}: ${applicationStatusLabels[changed.status] ?? "Status updated"}.`);
    if (status !== "All" && changed.status !== status && (positionId === "All" || changed.positionId === positionId)) activeFilter.current?.focus();
  }, [applications, status, positionId]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
        <p className="text-sm"><strong>{pending}</strong> awaiting a decision <span className="mx-2 text-border" aria-hidden="true">/</span><span className="text-gray-text">{applications.length} total applications</span></p>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <label htmlFor={positionInput} className="text-sm font-medium">Position</label>
          <Select ref={positionSelect} id={positionInput} value={positionId} onChange={(event) => setPositionId(event.target.value)} className="w-full sm:w-64">
            <option value="All">All positions</option>
            {positions.map((position) => <option key={position.project_position_id} value={position.project_position_id ?? ""}>{position.position_name ?? "Unnamed position"}</option>)}
          </Select>
        </div>
      </div>
      {!canDecide && <p className="border-l-2 border-border pl-4 text-sm text-gray-text">This project has ended. Applications are available for reference; decisions are closed.</p>}
      <div role="group" aria-label="Filter applicants by status" className="flex flex-wrap gap-x-6 border-b border-border">
        {statuses.map((value) => (
          <button key={value} ref={status === value ? activeFilter : undefined} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}
            className={`flex min-h-12 items-center gap-2 border-b-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-navy ${status === value ? "border-primary text-navy" : "border-transparent text-gray-text"}`}>
            {value === "All" ? "All" : applicationStatusLabels[value]}<span className="text-xs text-gray-text">{value === "All" ? forPosition.length : forPosition.filter((applicant) => applicant.status === value).length}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm text-gray-text">
        <p role="status" aria-atomic="true">Showing {visible.length} {visible.length === 1 ? "application" : "applications"} · {status === "All" ? "All statuses" : applicationStatusLabels[status]}</p>
        {selectedPosition && <p>{selectedPosition.remaining_count ?? 0} seats remaining for {selectedPosition.position_name}</p>}
      </div>
      <p role="status" aria-atomic="true" className="sr-only">{notice}</p>
      {visible.length === 0 ? (
        <EmptyState title={applications.length ? "No matching applications" : "No applicants yet"}
          description={applications.length ? "Choose another status or position to see more applications." : "Applications will appear here when someone applies for a position in your project."}
          action={applications.length ? <Button variant="outline" onClick={() => { setStatus("All"); setPositionId("All"); positionSelect.current?.focus(); }}>Clear filters</Button> : undefined} />
      ) : (
        <ul className="grid gap-3">{visible.map((applicant) => (
          <ApplicantRow key={applicant.id} applicant={applicant} projectId={projectId} canDecide={canDecide}
            position={positions.find((position) => position.project_position_id === applicant.positionId)} />
        ))}</ul>
      )}
    </div>
  );
}

function ApplicantRow({ applicant, position, projectId, canDecide }: {
  applicant: Applicant; position?: Position; projectId: string; canDecide: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const previousStatus = useRef(applicant.status);
  useEffect(() => {
    if (previousStatus.current === "PENDING" && applicant.status !== "PENDING") toggle.current?.focus();
    previousStatus.current = applicant.status;
  }, [applicant.status]);
  const initials = applicant.name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const remaining = position?.remaining_count ?? 0;
  const tone = applicant.status === "ACCEPTED" ? "success" : applicant.status === "REJECTED" ? "danger" : "neutral";

  return (
    <li className="min-w-0 rounded-xl border border-border bg-pure-white p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-soft-peach text-sm font-bold">{initials}</span>
        <div className="min-w-0 flex-1 basis-44">
          <h2 className="wrap-break-word text-lg font-semibold">{applicant.name}</h2>
          <p className="mt-1 text-sm text-gray-text">Position: {position?.position_name ?? "Unavailable"}</p>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <Badge tone={tone}>{applicationStatusLabels[applicant.status] ?? "Unknown status"}</Badge>
          <p className="text-xs text-gray-text">Applied <time dateTime={applicant.appliedAt}>{applicationDateFormat.format(new Date(applicant.appliedAt))}</time></p>
        </div>
        <Button ref={toggle} variant="outline" type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Hide Details" : "View Details"}<span className="sr-only"> for {applicant.name}</span>
        </Button>
      </div>
      <div id={panelId} hidden={!expanded} className="mt-5 border-t border-border pt-5">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
          <div className="min-w-0 space-y-5">
            <section><h3 className="text-sm font-semibold">Introduction</h3><p className="mt-2 wrap-break-word whitespace-pre-wrap text-sm leading-7 text-gray-text">{applicant.message || "No introduction provided."}</p></section>
            <section><h3 className="text-sm font-semibold">About the applicant</h3><p className="mt-2 wrap-break-word whitespace-pre-wrap text-sm leading-7 text-gray-text">{applicant.bio || "No bio provided."}</p></section>
            {applicant.feedback && <section className="border-l-2 border-border pl-4"><h3 className="text-sm font-semibold">Rejection feedback</h3><p className="mt-2 wrap-break-word whitespace-pre-wrap text-sm leading-7 text-gray-text">{applicant.feedback}</p></section>}
          </div>
          <div className="min-w-0 space-y-5 lg:border-l lg:border-border lg:pl-6">
            <section><h3 className="text-sm font-semibold">Department</h3><p className="mt-2 wrap-break-word text-sm text-gray-text">{applicant.department || "Not provided"}</p></section>
            <section><h3 className="text-sm font-semibold">Skills</h3>
              {applicant.skills.length ? <ul className="mt-2 flex flex-wrap gap-2">{applicant.skills.map((skill) => <li key={skill.name}><Badge className="whitespace-normal wrap-break-word">{skill.name} · {skill.level}</Badge></li>)}</ul> : <p className="mt-2 text-sm text-gray-text">No skills listed.</p>}
              <p className="mt-2 text-xs leading-5 text-gray-text">Skills are helpful context, not a requirement to apply.</p>
            </section>
            <section><h3 className="text-sm font-semibold">Contact</h3><p className="mt-2 wrap-break-word whitespace-pre-wrap text-sm leading-6 text-gray-text">{applicant.contact || "No contact details provided."}</p></section>
          </div>
        </div>
        <div className="mt-6 border-t border-border pt-5">
          {applicant.status === "PENDING" && canDecide ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-gray-text">{remaining} {remaining === 1 ? "seat" : "seats"} remaining for this position.</p>
              <DecisionForm projectId={projectId} applicationId={applicant.id} hasSeat={remaining > 0} />
            </div>
          ) : <p className="text-sm text-gray-text">{applicant.status === "ACCEPTED" ? "This applicant is now on your team." : applicant.status === "REJECTED" ? "Your feedback is visible to this applicant in My Applications." : applicant.status === "CANCELLED" ? "The applicant withdrew this application." : "Decisions are closed for this project."}
            {applicant.acceptedAt && <> Accepted <time dateTime={applicant.acceptedAt}>{applicationDateFormat.format(new Date(applicant.acceptedAt))}</time>.</>}
          </p>}
        </div>
      </div>
    </li>
  );
}
