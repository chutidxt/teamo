"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state";
import { CancelApplication } from "./cancel-application";

type Application = {
  id: string; projectId: string; title: string; position: string; status: string;
  appliedAt: string; acceptedAt: string | null; message: string | null; feedback: string | null;
};
const filters = [
  { status: "All", label: "All" },
  { status: "PENDING", label: "Pending" },
  { status: "ACCEPTED", label: "Accepted" },
  { status: "REJECTED", label: "Rejected" },
  { status: "CANCELLED", label: "Cancelled" },
];
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Bangkok" });

export function ApplicationsList({ applications }: { applications: Application[] }) {
  const [filter, setFilter] = useState("All");
  const activeFilter = useRef<HTMLButtonElement>(null);
  const previousApplications = useRef(applications);
  const visible = applications.filter((application) => filter === "All" || application.status === filter);

  useEffect(() => {
    const leftPending = previousApplications.current.some((old) => old.status === "PENDING"
      && applications.some((application) => application.id === old.id && application.status !== "PENDING"));
    previousApplications.current = applications;
    if (filter === "PENDING" && leftPending) activeFilter.current?.focus();
  }, [applications, filter]);

  return (
    <section aria-labelledby="applications-heading" className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="applications-heading" className="text-3xl font-bold tracking-tight md:text-4xl">My Applications</h1>
          <p className="mt-3 text-gray-text">Keep track of your next team, from first hello to accepted.</p>
        </div>
        <p className="text-sm text-gray-text">{applications.length} {applications.length === 1 ? "application" : "applications"}</p>
      </header>
      <div role="group" aria-label="Filter applications" className="flex gap-6 overflow-x-auto border-b border-border">
        {filters.map(({ status, label }) => (
          <button key={status} ref={filter === status ? activeFilter : undefined} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)}
            className={`flex min-h-12 shrink-0 items-center gap-2 border-b-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-navy ${filter === status ? "border-primary text-navy" : "border-transparent text-gray-text"}`}>
            {label}<span className="text-xs text-gray-text">{status === "All" ? applications.length : applications.filter((application) => application.status === status).length}</span>
          </button>
        ))}
      </div>
      <span role="status" aria-live="polite" className="sr-only">{visible.length} {visible.length === 1 ? "application" : "applications"} shown. Filter: {filters.find(({ status }) => status === filter)?.label}.</span>
      {visible.length === 0 ? (
        <EmptyState title={applications.length ? "No applications with this status" : "No applications yet"}
          description={applications.length ? "Choose another filter to see your applications." : "Your applications will appear here after you apply for a position."} />
      ) : (
        <ul className="grid gap-3">{visible.map((application) => <ApplicationCard key={application.id} application={application} />)}</ul>
      )}
    </section>
  );
}

function ApplicationCard({ application }: { application: Application }) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const previousStatus = useRef(application.status);
  useEffect(() => {
    if (previousStatus.current === "PENDING" && application.status === "CANCELLED") toggle.current?.focus();
    previousStatus.current = application.status;
  }, [application.status]);
  const label = filters.find(({ status }) => status === application.status)?.label ?? "Unknown status";
  const tone = application.status === "ACCEPTED" ? "success" : application.status === "REJECTED" ? "danger" : "neutral";
  const initials = application.title.replace(/^\[DEMO\]\s*/i, "").split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

  return (
    <li className="min-w-0 rounded-xl border border-border bg-pure-white p-5 md:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-soft-peach text-sm font-bold">{initials}</span>
        <div className="min-w-0 flex-1 basis-44">
          <h2 className="wrap-break-word text-lg font-semibold">{application.title}</h2>
          <p className="mt-1 text-sm text-gray-text">Position: {application.position}</p>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <span aria-live="polite" aria-atomic="true"><span className="sr-only">{application.title}: </span><Badge tone={tone}>{label}</Badge></span>
          <p className="text-xs text-gray-text">Applied <time dateTime={application.appliedAt}>{dateFormat.format(new Date(application.appliedAt))}</time></p>
        </div>
        <Button ref={toggle} type="button" variant="outline" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Hide Details" : "View Details"}<span className="sr-only"> for {application.title}</span>
        </Button>
      </div>
      {application.status === "ACCEPTED" && application.acceptedAt && (
        <p className="mt-3 text-xs text-gray-text md:ml-16">Accepted on <time dateTime={application.acceptedAt}>{dateFormat.format(new Date(application.acceptedAt))}</time></p>
      )}
      <div id={panelId} hidden={!expanded} className="mt-5 max-w-2xl border-t border-border pt-5">
        <div className="flex flex-col items-start gap-5">
          {application.message && <div><h3 className="text-sm font-semibold">Your introduction</h3><p className="mt-2 wrap-break-word whitespace-pre-wrap text-sm leading-7 text-gray-text">{application.message}</p></div>}
          {application.status === "PENDING" && <p className="border-l-2 border-border pl-4 text-sm leading-6 text-gray-text">Your application is with the project owner. You'll see their decision here.</p>}
          {application.status === "ACCEPTED" && <div className="border-l-2 border-success pl-4"><p className="text-sm font-semibold">You're on the team.</p><p className="mt-1 text-sm text-gray-text">This project is now available in My Projects.</p></div>}
          {application.status === "REJECTED" && application.feedback && <div className="border-l-2 border-border pl-4"><h3 className="text-sm font-semibold">Feedback from the owner</h3><p className="mt-2 wrap-break-word whitespace-pre-wrap text-sm leading-7 text-gray-text">{application.feedback}</p></div>}
          {application.status === "CANCELLED" && <p className="text-sm text-gray-text">You withdrew this application. It stays in your history.</p>}
          <ButtonLink variant="outline" href={`/projects/${application.projectId}`}>View Project</ButtonLink>
          {application.status === "PENDING" && <CancelApplication applicationId={application.id} />}
        </div>
      </div>
    </li>
  );
}
