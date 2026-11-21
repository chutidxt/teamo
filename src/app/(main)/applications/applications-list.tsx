"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { DocumentIcon, EyeIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/state";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { PageHeader } from "@/components/ui/page-header";
import { applicationDateFormat as dateFormat, applicationStatusLabels } from "@/lib/application-display";
import { CancelApplication } from "./cancel-application";
import { projectHref } from "@/lib/project-origin";

type Application = {
  id: string; projectId: string; title: string; position: string; status: string;
  appliedAt: string; acceptedAt: string | null; message: string | null; feedback: string | null;
};
const filters = [
  { status: "All", label: "All" },
  ...Object.entries(applicationStatusLabels).map(([status, label]) => ({ status, label })),
];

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
      <PageHeader headingId="applications-heading" title="My Applications" description="Keep track of your next team, from first hello to accepted.">
        <p className="text-sm text-gray-text">{applications.length} {applications.length === 1 ? "application" : "applications"}</p>
      </PageHeader>
      <FilterTabs label="Filter applications" value={filter} onChange={setFilter} wrap={false}
        options={filters.map(({ status, label }) => ({ value: status, label, count: status === "All" ? applications.length : applications.filter((application) => application.status === status).length,
          ref: filter === status ? activeFilter : undefined }))} />
      <span role="status" aria-live="polite" className="sr-only">{visible.length} {visible.length === 1 ? "application" : "applications"} shown. Filter: {filters.find(({ status }) => status === filter)?.label}.</span>
      {visible.length === 0 ? (
        <EmptyState icon={<DocumentIcon />}
          title={applications.length ? `No ${(filters.find(({ status }) => status === filter)?.label ?? "").toLowerCase()} applications` : "No applications yet"}
          description={applications.length ? "Choose another filter to see your applications." : "Your applications will appear here after you apply for a position."}
          action={applications.length ? <Button variant="outline" onClick={() => setFilter("All")}>Show all applications</Button> : <ButtonLink href="/explore" variant="outline">Explore projects</ButtonLink>} />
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

  return (
    <li className="min-w-0 rounded-xl border border-border bg-pure-white p-5 md:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <InitialsAvatar name={application.title.replace(/^\[DEMO\]\s*/i, "")} className="size-12 rounded-xl bg-soft-peach text-sm font-bold" />
        <div className="min-w-0 flex-1 basis-44">
          <h2 className="wrap-break-word text-lg font-semibold">{application.title}</h2>
          <p className="mt-1 text-sm text-gray-text">Position: {application.position}</p>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <span aria-live="polite" aria-atomic="true"><span className="sr-only">{application.title}: </span><Badge tone={tone}>{label}</Badge></span>
          <p className="text-xs text-gray-text">Applied <time dateTime={application.appliedAt}>{dateFormat.format(new Date(application.appliedAt))}</time></p>
        </div>
        <Button ref={toggle} type="button" variant="outline" className="ml-auto" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Hide details" : "Show details"}<span className="sr-only"> for {application.title}</span>
        </Button>
      </div>
      {application.status === "ACCEPTED" && application.acceptedAt && (
        <p className="mt-3 text-xs text-gray-text md:ml-16">Accepted on <time dateTime={application.acceptedAt}>{dateFormat.format(new Date(application.acceptedAt))}</time></p>
      )}
      <div id={panelId} hidden={!expanded} className="mt-5 border-t border-border pt-5">
        <div className="flex max-w-2xl flex-col items-start gap-5">
          {application.message && <div><h3 className="text-sm font-semibold">Your introduction</h3><p className="mt-2 wrap-break-word whitespace-pre-wrap text-sm leading-7 text-gray-text">{application.message}</p></div>}
          {application.status === "PENDING" && <p className="border-l-2 border-border pl-4 text-sm leading-6 text-gray-text">Your application is with the project owner. You'll see their decision here.</p>}
          {application.status === "ACCEPTED" && <div className="border-l-2 border-success pl-4"><p className="text-sm font-semibold">You're on the team.</p><p className="mt-1 text-sm text-gray-text">This project is now available in My Projects.</p></div>}
          {application.status === "REJECTED" && application.feedback && <div className="border-l-2 border-border pl-4"><h3 className="text-sm font-semibold">Feedback from the owner</h3><p className="mt-2 wrap-break-word whitespace-pre-wrap text-sm leading-7 text-gray-text">{application.feedback}</p></div>}
          {application.status === "CANCELLED" && <p className="text-sm text-gray-text">You withdrew this application. It stays in your history.</p>}
        </div>
        <div className="mt-5 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
          {application.status === "PENDING" && <CancelApplication applicationId={application.id} />}
          <ButtonLink variant="outline" href={application.status === "REJECTED" ? "/explore" : projectHref(application.projectId, "applications")}>
            {application.status === "REJECTED" ? "Explore more" : <><EyeIcon className="size-4" />View project</>}
          </ButtonLink>
        </div>
      </div>
    </li>
  );
}
