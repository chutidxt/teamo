"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { controlClass } from "./field";

export type ListOption = { value: string; label: string; group?: string };

const MAX_LIST_HEIGHT = 288;
const MIN_COMFORTABLE_HEIGHT = 220;
const MIN_LIST_HEIGHT = 160;
const LIST_GAP = 16;

type Props = Omit<ComponentProps<"button">, "value" | "onChange" | "name" | "type" | "role" | "placeholder"> & {
  id: string;
  options: ListOption[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  allLabel?: string;
  name?: string;
  form?: string;
};

export function ListSelect({
  id,
  options: baseOptions,
  value,
  onValueChange,
  placeholder,
  allLabel,
  name,
  form,
  className,
  disabled,
  onBlur,
  ...props
}: Props) {
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () => (allLabel ? [{ value: "", label: allLabel }, ...baseOptions] : baseOptions),
    [allLabel, baseOptions],
  );
  const selected = options.find((o) => o.value === value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [place, setPlace] = useState({ up: false, maxHeight: MAX_LIST_HEIGHT });
  const typed = useRef({ text: "", at: 0 });

  function measure() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const below = window.innerHeight - rect.bottom - LIST_GAP;
    const above = rect.top - LIST_GAP;
    const up = below < MIN_COMFORTABLE_HEIGHT && above > below;
    const room = up ? above : below;
    const maxHeight = Math.max(MIN_LIST_HEIGHT, Math.min(MAX_LIST_HEIGHT, room));
    setPlace((current) => (current.up === up && current.maxHeight === maxHeight ? current : { up, maxHeight }));
  }

  useLayoutEffect(() => {
    if (open) measure();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function openList() {
    if (disabled) return;
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }

  function close(returnFocus: boolean) {
    setOpen(false);
    setActive(-1);
    if (returnFocus) buttonRef.current?.focus();
  }

  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    onValueChange(option.value);
    close(true);
  }

  function typeahead(char: string) {
    const now = Date.now();
    const recent = now - typed.current.at < 800;
    const text = recent ? typed.current.text + char : char;
    typed.current = { text, at: now };
    const start = recent && text.length > 1 ? Math.max(active, 0) : Math.max(active + 1, 0);
    const search = (from: number) => options.findIndex((o, i) => i >= from && o.label.toLocaleLowerCase().startsWith(text.toLocaleLowerCase()));
    let index = search(start);
    if (index < 0) index = search(0);
    if (index >= 0) setActive(index);
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(options.length - 1, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) typeahead(e.key);
    }
  }

  const groups: { name?: string; items: { option: ListOption; index: number }[] }[] = [];
  options.forEach((option, index) => {
    const last = groups[groups.length - 1];
    if (last && last.name === option.group) last.items.push({ option, index });
    else groups.push({ name: option.group, items: [{ option, index }] });
  });

  return (
    <div className="relative">
      <button
        {...props}
        ref={buttonRef}
        id={id}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-opt-${active}` : undefined}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={onKeyDown}
        onBlur={(e) => {
          setOpen(false);
          setActive(-1);
          onBlur?.(e);
        }}
        className={cn(
          controlClass,
          "flex cursor-pointer items-center gap-3 text-left hover:border-gray-text disabled:cursor-not-allowed",
          className,
        )}
      >
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-gray-text")}>{selected ? selected.label : placeholder}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={cn("size-4 shrink-0 text-gray-text transition-transform", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 8 5 5 5-5" />
        </svg>
      </button>
      {name ? <input type="hidden" name={name} value={value} form={form} /> : null}

      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-labelledby={id}
        hidden={!open}
        onMouseDown={(e) => e.preventDefault()}
        style={{ maxHeight: place.maxHeight }}
        className={cn(
          "absolute inset-x-0 z-20 overflow-y-auto rounded-xl border border-border bg-pure-white p-1.5 shadow-picker",
          place.up ? "bottom-full mb-2" : "top-full mt-2",
        )}
      >
        {groups.map((group, g) => {
          const items = group.items.map(({ option, index }) => {
            const isSelected = option.value === value && (option.value !== "" || Boolean(allLabel));
            return (
              <div
                key={`${option.value}-${index}`}
                id={`${listId}-opt-${index}`}
                data-index={index}
                role="option"
                aria-selected={isSelected}
                onClick={() => choose(index)}
                onMouseMove={() => active !== index && setActive(index)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-navy",
                  index === active && "bg-gray-bg",
                  isSelected && "bg-soft-peach font-semibold",
                )}
              >
                <span className="flex-1 [overflow-wrap:anywhere]">{option.label}</span>
                {isSelected ? <span aria-hidden="true">✓</span> : null}
              </div>
            );
          });
          if (!group.name) return <div key={`g-${g}`}>{items}</div>;
          const headerId = `${listId}-group-${g}`;
          return (
            <div key={`g-${g}`} role="group" aria-labelledby={headerId}>
              <div id={headerId} className="px-3 pb-1 pt-2 text-xs font-semibold text-gray-text">
                {group.name}
              </div>
              {items}
            </div>
          );
        })}
      </div>
    </div>
  );
}
