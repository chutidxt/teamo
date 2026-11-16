"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const YEARS_SHOWN = 12;
const PANEL_HEIGHT = 440;

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`; // m is 0-based
function parse(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m: m - 1, d };
}
function addDays(iso: string, days: number) {
  const { y, m, d } = parse(iso);
  const date = new Date(Date.UTC(y, m, d + days));
  return toIso(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}
const format = (iso: string, options: Intl.DateTimeFormatOptions) => {
  const { y, m, d } = parse(iso);
  return new Date(Date.UTC(y, m, d)).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
};
const monthIndex = (y: number, m: number) => y * 12 + m;

const QUICK_PICKS = [
  { label: "In 1 week", days: 7 },
  { label: "In 2 weeks", days: 14 },
  { label: "In 1 month", days: 30 },
];

type Mode = "day" | "month" | "year";

export function DatePicker({
  id,
  name,
  today,
  placeholder = "Pick a date",
  allowPast = false,
  quickPicks = false,
  max,
  value: controlledValue,
  onChange,
  invalid = false,
}: {
  id: string;
  name: string;
  today: string;
  placeholder?: string;
  allowPast?: boolean;
  quickPicks?: boolean;
  max?: string;
  value?: string;
  onChange?: (value: string) => void;
  invalid?: boolean;
}) {
  const [ownValue, setOwnValue] = useState("");
  const value = controlledValue ?? ownValue;
  const setValue = (next: string) => {
    setOwnValue(next);
    onChange?.(next);
  };
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [mode, setMode] = useState<Mode>("day");
  const start = parse(today);
  const [view, setView] = useState({ y: start.y, m: start.m });
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const first = allowPast ? monthIndex(start.y - 5, 0) : monthIndex(start.y, start.m);
  const last = max ? monthIndex(parse(max).y, parse(max).m) : monthIndex(start.y + YEARS_SHOWN - 1, 11);
  const minYear = Math.floor(first / 12);
  const maxYear = Math.floor(last / 12);
  const here = monthIndex(view.y, view.m);
  const canToday = !max || today <= max;

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  useEffect(() => {
    if (open) panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [open, mode, up]);

  function toggle() {
    if (!open) {
      const base = parse(value || today);
      setView({ y: base.y, m: base.m });
      setMode("day");
      const rect = trigger.current?.getBoundingClientRect();
      if (rect) setUp(window.innerHeight - rect.bottom < PANEL_HEIGHT && rect.top > window.innerHeight - rect.bottom);
    }
    setOpen(!open);
  }

  function choose(iso: string) {
    setValue(iso);
    setOpen(false);
    trigger.current?.focus();
  }

  function step(delta: number) {
    const index = here + delta;
    setView({ y: Math.floor(index / 12), m: index % 12 });
  }

  function pickMonth(m: number) {
    setView((current) => ({ ...current, m }));
    setMode("day");
  }

  function pickYear(y: number) {
    const lowest = y === minYear ? first % 12 : 0;
    const highest = y === maxYear ? last % 12 : 11;
    setView((current) => ({ y, m: Math.min(Math.max(current.m, lowest), highest) }));
    setMode("month");
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    if (mode !== "day") setMode("day");
    else {
      setOpen(false);
      trigger.current?.focus();
    }
  }

  const firstWeekday = (new Date(Date.UTC(view.y, view.m, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const years = Array.from({ length: Math.min(maxYear - minYear + 1, YEARS_SHOWN) }, (_, i) => minYear + i);
  const nav = "flex size-11 items-center justify-center rounded-lg text-navy hover:bg-gray-bg disabled:text-gray-text/40 disabled:hover:bg-transparent";
  const crumb = "inline-flex min-h-10 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-navy transition-colors hover:bg-soft-peach focus-visible:outline-2 focus-visible:outline-primary aria-expanded:bg-soft-peach";
  const cell = "min-h-11 rounded-lg border text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-transparent disabled:bg-gray-bg disabled:text-gray-text/40";

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <input type="hidden" name={name} value={value} />
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-calendar`}
        aria-invalid={invalid || undefined}
        onClick={toggle}
        className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-pure-white px-4 text-left text-sm transition-colors hover:border-gray-text focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 aria-invalid:border-danger"
      >
        <span className={value ? "text-navy" : "text-gray-text"}>{value ? format(value, { day: "numeric", month: "short", year: "numeric" }) : placeholder}</span>
        <CalendarIcon className="size-5 shrink-0 text-gray-text" />
      </button>

      {open && (
        <div
          ref={panel}
          id={`${id}-calendar`}
          className={cn(
            "absolute inset-x-0 z-30 rounded-xl border border-border bg-pure-white p-3 shadow-picker sm:inset-x-auto sm:w-80",
            up ? "bottom-full mb-2" : "top-full mt-2",
          )}
        >
          <div className="mb-2 flex items-center justify-between gap-1">
            <button type="button" aria-label="Previous month" disabled={mode !== "day" || here <= first} onClick={() => step(-1)} className={nav}>
              <ChevronLeftIcon className="size-5" />
            </button>
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Choose month" aria-expanded={mode === "month"} onClick={() => setMode(mode === "month" ? "day" : "month")} className={crumb}>
                {format(toIso(view.y, view.m, 1), { month: "long" })}
                <ChevronRightIcon className="size-4 rotate-90 text-gray-text" />
              </button>
              <button type="button" aria-label="Choose year" aria-expanded={mode === "year"} onClick={() => setMode(mode === "year" ? "day" : "year")} className={crumb}>
                {view.y}
                <ChevronRightIcon className="size-4 rotate-90 text-gray-text" />
              </button>
            </div>
            <button type="button" aria-label="Next month" disabled={mode !== "day" || here >= last} onClick={() => step(1)} className={nav}>
              <ChevronRightIcon className="size-5" />
            </button>
          </div>

          {mode === "day" && (
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1 text-xs text-gray-text">{day}</span>
              ))}
              {Array.from({ length: firstWeekday }, (_, i) => <span key={`gap-${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const iso = toIso(view.y, view.m, i + 1);
                const past = !allowPast && iso < today;
                const late = Boolean(max && iso > max);
                const disabled = past || late;
                const reason = past
                  ? "This day has already passed"
                  : late && max
                    ? `Applications must close on or before the event date (${format(max, { day: "numeric", month: "short", year: "numeric" })})`
                    : undefined;
                const button = (
                  <button
                    key={iso}
                    type="button"
                    disabled={disabled}
                    aria-label={`${format(iso, { day: "numeric", month: "long", year: "numeric" })}${reason ? `, unavailable. ${reason}` : ""}`}
                    aria-pressed={iso === value}
                    onClick={() => choose(iso)}
                    className={cn(
                      "h-10 w-full rounded-lg text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                      iso === value ? "bg-primary font-semibold text-pure-white" : "text-navy hover:bg-soft-peach",
                      iso === today && iso !== value && "ring-1 ring-inset ring-light-orange",
                      disabled && "pointer-events-none cursor-not-allowed text-gray-text/40 hover:bg-transparent",
                    )}
                  >
                    {i + 1}
                  </button>
                );
                return disabled ? (
                  <span key={iso} title={reason} className="block cursor-not-allowed">
                    {button}
                  </span>
                ) : (
                  button
                );
              })}
            </div>
          )}

          {mode === "day" && max && (
            <p className="text-xs text-gray-text">Days after the event date can&apos;t be picked.</p>
          )}

          {mode === "month" && (
            <div role="group" aria-label={`Months of ${view.y}`} className="grid grid-cols-3 gap-1.5">
              {Array.from({ length: 12 }, (_, m) => {
                const out = monthIndex(view.y, m) < first || monthIndex(view.y, m) > last;
                const selected = m === view.m;
                return (
                  <button
                    key={m}
                    type="button"
                    disabled={out}
                    aria-pressed={selected}
                    onClick={() => pickMonth(m)}
                    className={cn(cell, selected ? "border-primary bg-primary font-semibold text-pure-white" : "border-border text-navy hover:border-primary hover:bg-soft-peach")}
                  >
                    {format(toIso(view.y, m, 1), { month: "short" })}
                  </button>
                );
              })}
            </div>
          )}

          {mode === "year" && (
            <div role="group" aria-label="Years" className="grid grid-cols-3 gap-1.5">
              {years.map((y) => (
                <button
                  key={y}
                  type="button"
                  aria-pressed={y === view.y}
                  onClick={() => pickYear(y)}
                  className={cn(cell, y === view.y ? "border-primary bg-primary font-semibold text-pure-white" : "border-border text-navy hover:border-primary hover:bg-soft-peach")}
                >
                  {y}
                </button>
              ))}
            </div>
          )}

          {mode === "day" && quickPicks && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <span className="text-xs text-gray-text">Quick pick:</span>
              {QUICK_PICKS.filter((pick) => !max || addDays(today, pick.days) <= max).map((pick) => (
                <button key={pick.days} type="button" onClick={() => choose(addDays(today, pick.days))} className="min-h-9 rounded-full bg-gray-bg px-3 text-xs font-semibold text-navy hover:bg-soft-peach">
                  {pick.label}
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
            <button
              type="button"
              disabled={!value}
              onClick={() => choose("")}
              className="inline-flex min-h-10 items-center rounded-lg border border-navy bg-pure-white px-3 text-sm font-semibold text-navy transition-colors hover:border-primary hover:bg-soft-peach hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-border disabled:text-gray-text/60 disabled:hover:bg-pure-white"
            >
              Clear
            </button>
            {canToday && (
              <button
                type="button"
                onClick={() => choose(today)}
                className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-primary hover:bg-soft-peach focus-visible:outline-2 focus-visible:outline-primary"
              >
                Today
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
