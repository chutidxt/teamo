"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckIcon, CloseIcon, CopyIcon } from "@/components/ui/icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useToast } from "@/components/ui/toast";
import { applicationDateFormat, applicationStatusLabels } from "@/lib/application-display";
import { parseContactInfo } from "@/lib/contact-info";
import { MESSAGES } from "@/lib/notice";
import { ConfirmDecision, DecisionButtons, type Decision } from "./decision-form";
import { statusTone, type Applicant } from "./applicant-row";

const heading = "text-sm font-semibold";

export function ApplicantProfilePanel({ applicant, projectId, canDecide, hasSeat, positionName, onClose, reason, onReasonChange }: {
  applicant: Applicant; projectId: string; canDecide: boolean; hasSeat: boolean; positionName: string; onClose: () => void;
  reason: string; onReasonChange: (reason: string) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const previousStatus = useRef(applicant.status);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ y: number; t: number } | null>(null);

  // Phones show this as a bottom sheet: pull the header down to dismiss it (the close button and Escape still work).
  function dragStart(event: ReactPointerEvent<HTMLElement>) {
    if (!window.matchMedia("(max-width: 639px)").matches || (event.target as HTMLElement).closest("button")) return;
    drag.current = { y: event.clientY, t: performance.now() };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function dragMove(event: ReactPointerEvent<HTMLElement>) {
    if (drag.current) setDragY(Math.max(0, event.clientY - drag.current.y));
  }
  function dragEnd(event: ReactPointerEvent<HTMLElement>, cancelled = false) {
    if (!drag.current) return;
    const distance = Math.max(0, event.clientY - drag.current.y);
    const speed = distance / Math.max(performance.now() - drag.current.t, 1);
    drag.current = null;
    setDragging(false);
    if (!cancelled && (distance > 120 || (distance > 40 && speed > 0.6))) onClose();
    else setDragY(0);
  }

  useEffect(() => {
    closeButton.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") return onClose();
      if (event.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], textarea:not(:disabled)")];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; };
  }, [onClose]);

  // The decision bar unmounts once the status changes, so keep focus inside the dialog.
  useEffect(() => {
    if (previousStatus.current === "PENDING" && applicant.status !== "PENDING") {
      setDecision(null);
      closeButton.current?.focus();
    }
    previousStatus.current = applicant.status;
  }, [applicant.status]);

  const applied = new Date(applicant.appliedAt);
  const bangkokYear = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }).slice(0, 4);
  const appliedLabel = bangkokYear(applied) === bangkokYear(new Date())
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Bangkok" }).format(applied)
    : applicationDateFormat.format(applied);
  const pending = applicant.status === "PENDING";
  const detailsHidden = applicant.status === "REJECTED" || applicant.status === "CANCELLED";
  const have = applicant.recommended.filter((name) => applicant.matched.includes(name));
  const other = applicant.skills.filter((skill) => !applicant.recommended.includes(skill.name));
  const levelOf = (name: string) => applicant.skills.find((skill) => skill.name === name)?.level;

  const bar = (children: ReactNode) => <div className="shrink-0">{children}</div>;
  let footer: ReactNode;
  if (pending && canDecide) {
    footer = decision ? (
      <ConfirmDecision projectId={projectId} applicationId={applicant.id} decision={decision} name={applicant.name} onBack={() => setDecision(null)} reason={reason} onReasonChange={onReasonChange} />
    ) : (
      <div className="border-t border-border p-4">
        <DecisionButtons fill hasSeat={hasSeat} onChoose={setDecision} />
        {!hasSeat && <p className="mt-2 text-xs text-gray-text">{positionName} is full, so you can only reject.</p>}
      </div>
    );
  } else {
    const text = applicant.status === "ACCEPTED" ? `${applicant.name} is on your team.`
      : applicant.status === "REJECTED" ? "You rejected this application."
      : applicant.status === "CANCELLED" ? "The applicant withdrew this application."
      : "Decisions are closed for this project.";
    footer = <p className="border-t border-border p-4 text-center text-sm text-gray-text">{text}</p>;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-navy/60 sm:items-stretch sm:justify-end" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="profile-title" style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
        className={`flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-pure-white shadow-picker sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none ${dragging ? "" : "transition-transform duration-200 ease-out motion-reduce:transition-none"}`}>
        <header className="shrink-0 touch-none border-b border-border p-4 sm:touch-auto sm:p-5"
          onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={(event) => dragEnd(event)} onPointerCancel={(event) => dragEnd(event, true)}>
          <div aria-hidden="true" className="mx-auto -mt-1 mb-3 h-1.5 w-10 rounded-full bg-border sm:hidden" />
          <div className="flex items-start gap-3">
            <UserAvatar name={applicant.name} imageUrl={applicant.imageUrl} className="size-12 rounded-full bg-soft-peach text-base font-bold" />
            <div className="min-w-0 flex-1">
              <h2 id="profile-title" className="wrap-break-word text-lg font-bold">{applicant.name}</h2>
              {applicant.department && <p className="wrap-break-word text-sm text-gray-text">{applicant.department}</p>}
            </div>
            <Button ref={closeButton} variant="ghost" size="icon" aria-label="Close profile" onClick={onClose}><CloseIcon className="size-5" /></Button>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-gray-bg px-3 py-2 text-sm">
            <span className="flex min-w-0 flex-1 items-baseline gap-1" title={`${positionName} · Applied ${applicationDateFormat.format(applied)}`}>
              <strong className="min-w-0 truncate font-semibold">{positionName}</strong>
              <span className="shrink-0 whitespace-nowrap text-slate">· <span className="sr-only sm:not-sr-only">Applied </span>{appliedLabel}</span>
            </span>
            <Badge tone={statusTone(applicant.status)} className="shrink-0">{applicationStatusLabels[applicant.status] ?? "Status"}</Badge>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-5">
          <section>
            <h3 className={heading}>Introduction</h3>
            <p className="mb-2 text-xs text-gray-text">Written by the applicant for this project</p>
            <div className="rounded-xl border border-primary/20 bg-soft-peach p-4">
              <p className="wrap-break-word whitespace-pre-wrap text-[15px] leading-6">{applicant.message || <span className="text-slate">No introduction provided.</span>}</p>
            </div>
          </section>

          {detailsHidden ? (
            <p className="rounded-xl bg-gray-bg p-4 text-sm leading-6 text-slate">Skills, bio and contact details are hidden once an application is rejected or withdrawn.</p>
          ) : (<>
          <section>
            <h3 className={`${heading} mb-2`}>Skills</h3>
            {have.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {have.map((name) => <li key={name}><Badge tone="success">{name}{levelOf(name) ? ` · ${levelOf(name)}` : ""}<span className="sr-only"> (recommended)</span></Badge></li>)}
              </ul>
            )}
            {other.length > 0 && (
              <>
                {have.length > 0 && <p className="mb-1.5 mt-3 text-xs text-gray-text">Other skills</p>}
                <ul className="flex flex-wrap gap-1.5">{other.map((skill) => <li key={skill.name}><Badge className="whitespace-normal wrap-break-word">{skill.name} · {skill.level}</Badge></li>)}</ul>
              </>
            )}
            {applicant.skills.length === 0 && <p className="text-sm text-gray-text">No skills listed.</p>}
          </section>

          <section>
            <h3 className={`${heading} mb-1`}>About</h3>
            <p className="wrap-break-word whitespace-pre-wrap text-sm leading-6">{applicant.bio || <span className="text-gray-text">No bio provided.</span>}</p>
          </section>

          <ContactSection contact={applicant.contact} />
          </>)}

          {applicant.feedback && (
            <section>
              <h3 className={`${heading} mb-1`}>Your decision</h3>
              <p className="wrap-break-word whitespace-pre-wrap rounded-xl bg-gray-bg p-4 text-sm leading-6">{applicant.feedback}</p>
            </section>
          )}
        </div>
        {bar(footer)}
      </div>
    </div>
  );
}

function ContactSection({ contact }: { contact: string | null }) {
  const rows = parseContactInfo(contact);
  const [copied, setCopied] = useState<number | null>(null);
  const { show } = useToast();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy(index: number, value: string) {
    try { await navigator.clipboard.writeText(value); } catch { return; }
    setCopied(index);
    show(MESSAGES.copied);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 2000);
  }

  return (
    <section>
      <h3 className={heading}>Contact</h3>
      <p className="text-xs text-gray-text">Only Project Owner can see this</p>
      {rows.length === 0 ? <p className="mt-1 text-sm text-gray-text">No contact details provided.</p> : (
        <ul className="mt-1">
          {rows.map((row, index) => {
            const name = row.platform || "Contact";
            return (
              <li key={index} className="flex items-center justify-between gap-2 py-1.5">
                <div className="min-w-0">
                  <p className="text-xs text-gray-text">{name}</p>
                  <p className="wrap-break-word text-sm">{row.value}</p>
                </div>
                <button type="button" aria-label={`Copy ${name} contact`} onClick={() => copy(index, row.value)}
                  className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border hover:bg-gray-bg focus-visible:outline-2 focus-visible:outline-primary ${copied === index ? "text-success" : "text-gray-text hover:text-navy"}`}>
                  {copied === index ? <CheckIcon className="size-5" /> : <CopyIcon className="size-5" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
