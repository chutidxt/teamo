"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ChevronRightIcon, SearchIcon } from "./icons";

type Option = { id: string; name: string };

const PANEL_WIDTH = 256;
const PANEL_GAP = 16;

export function SearchPicker({
  id,
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder = "Search…",
  emptyText = "No match. Try another word.",
  variant = "field",
  disabled = false,
  invalid = false,
  describedBy,
  label,
  className,
}: {
  id?: string;
  options: Option[];
  value?: string;
  onChange: (id: string) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  variant?: "field" | "pill";
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  label: string;
  className?: string;
}) {
  const uid = useId();
  const listId = `${uid}-list`;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState({ shift: 0, up: false });

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? options.filter((option) => option.name.toLowerCase().includes(needle)) : options;
  }, [options, query]);
  const selected = options.find((option) => option.id === value);

  function openPanel() {
    const rect = trigger.current?.getBoundingClientRect();
    if (rect) {
      const width = variant === "pill" ? Math.min(PANEL_WIDTH, window.innerWidth - PANEL_GAP * 2) : rect.width;
      setPlace({
        shift: variant === "pill" ? Math.min(0, window.innerWidth - PANEL_GAP - (rect.left + width)) : 0,
        up: window.innerHeight - rect.bottom < 300 && rect.top > window.innerHeight - rect.bottom,
      });
    }
    setQuery("");
    setActive(0);
    setOpen(true);
  }

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) trigger.current?.focus();
  }

  function choose(option: Option) {
    onChange(option.id);
    close();
  }

  useEffect(() => {
    if (open) search.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, uid]);

  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return; // Thai/other IME input in progress
    const last = shown.length - 1;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (current >= last ? 0 : current + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (current <= 0 ? last : current - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(Math.max(last, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (shown[active]) choose(shown[active]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Tab") {
      close(false);
    }
  }

  return (
    <div ref={root} className={cn("relative", variant === "field" && "min-w-0", className)}>
      <button
        ref={trigger}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={variant === "pill" ? label : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? close(false) : openPanel())}
        className={
          variant === "pill"
            ? "inline-flex min-h-9 cursor-pointer items-center rounded-full border border-dashed border-gray-text/60 bg-pure-white px-3 text-xs font-semibold text-slate transition-colors hover:border-primary hover:bg-soft-peach hover:text-navy focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            : "flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-pure-white px-4 text-left text-sm transition-colors hover:border-gray-text focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-gray-bg disabled:text-gray-text disabled:hover:border-border aria-invalid:border-danger"
        }
      >
        {variant === "pill" ? (
          placeholder
        ) : (
          <>
            <span className={cn("truncate", selected ? "text-navy" : "text-gray-text")}>{selected?.name ?? placeholder}</span>
            <ChevronRightIcon className={cn("size-5 shrink-0 text-gray-text transition-transform", open ? "-rotate-90" : "rotate-90")} />
          </>
        )}
      </button>

      {open && (
        <div
          style={variant === "pill" ? { left: place.shift, width: Math.min(PANEL_WIDTH, window.innerWidth - PANEL_GAP * 2) } : undefined}
          className={cn(
            "absolute z-30 overflow-hidden rounded-xl border border-border bg-pure-white shadow-picker",
            variant === "field" && "inset-x-0",
            place.up ? "bottom-full mb-2" : "top-full mt-2",
          )}
        >
          <div className="relative border-b border-border">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-gray-text" />
            <input
              ref={search}
              type="text"
              role="combobox"
              aria-label={label}
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={shown[active] ? `${uid}-opt-${active}` : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              value={query}
              placeholder={searchPlaceholder}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onSearchKeyDown}
              className="min-h-11 w-full bg-transparent pl-10 pr-3 text-sm text-navy placeholder:text-gray-text focus:outline-none"
            />
          </div>
          <ul id={listId} role="listbox" aria-label={label} className="max-h-64 overflow-y-auto p-1">
            {shown.length === 0 && <li role="presentation" className="px-3 py-3 text-sm text-gray-text">{emptyText}</li>}
            {shown.map((option, index) => (
              <li
                key={option.id}
                id={`${uid}-opt-${index}`}
                role="option"
                aria-selected={option.id === value}
                onPointerMove={() => setActive(index)}
                onClick={() => choose(option)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm",
                  index === active && "bg-gray-bg",
                  option.id === value && "bg-soft-peach font-semibold",
                )}
              >
                {option.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
