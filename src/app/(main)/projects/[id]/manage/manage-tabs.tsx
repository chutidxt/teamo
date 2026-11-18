"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tab = "applicants" | "team";

export function ManageTabs({ initial, pending, applicants, team }: { initial: Tab; pending: number; applicants: ReactNode; team: ReactNode }) {
  const [tab, setTab] = useState<Tab>(initial);
  const refs = useRef<Record<Tab, HTMLButtonElement | null>>({ applicants: null, team: null });

  function choose(next: Tab, focus = false) {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
    if (focus) refs.current[next]?.focus();
  }

  function onKey(event: KeyboardEvent) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      choose(tab === "applicants" ? "team" : "applicants", true);
    }
  }

  const item = (value: Tab, label: string, badge?: ReactNode) => (
    <button
      key={value} ref={(node) => { refs.current[value] = node; }} type="button" role="tab" id={`tab-${value}`}
      aria-selected={tab === value} aria-controls={`panel-${value}`} tabIndex={tab === value ? 0 : -1}
      onClick={() => choose(value)} onKeyDown={onKey}
      className={cn("flex min-h-12 flex-1 items-center justify-center gap-2 border-b-[3px] text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-navy sm:flex-none sm:justify-start sm:px-1 sm:text-base",
        tab === value ? "border-navy text-navy" : "border-transparent text-gray-text")}
    >
      {label}{badge}
    </button>
  );

  return (
    <div>
      <div role="tablist" aria-label="Manage project sections" className="flex gap-0 border-b border-border sm:gap-6">
        {item("applicants", "Applicants", pending > 0 && (
          <span className="min-w-5 rounded-full bg-primary px-1.5 py-px text-center text-[11px] font-semibold leading-4 text-pure-white lg:px-2 lg:py-0.5 lg:text-xs" aria-label={`${pending} pending ${pending === 1 ? "application" : "applications"}`}>{pending}<span className="hidden lg:inline"> pending</span></span>
        ))}
        {item("team", "Team members")}
      </div>
      <div role="tabpanel" id="panel-applicants" aria-labelledby="tab-applicants" hidden={tab !== "applicants"} className="pt-4">{applicants}</div>
      <div role="tabpanel" id="panel-team" aria-labelledby="tab-team" hidden={tab !== "team"} className="pt-4">{team}</div>
    </div>
  );
}
