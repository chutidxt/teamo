"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { controlClass } from "./field";

export type ComboboxOption = {
  value: string;
  label: string;
  /** หัวข้อกลุ่มที่แสดงเหนือผลลัพธ์ และค้นหาได้ด้วย เช่น ชื่อคณะ */
  group?: string;
};

const MAX_LIST_HEIGHT = 288;
const MIN_COMFORTABLE_HEIGHT = 220;
const MIN_LIST_HEIGHT = 160;
const LIST_GAP = 16;

const normalize = (s: string) => s.normalize("NFC").toLocaleLowerCase().trim();

/** ตรงเมื่อทุกคำที่พิมพ์อยู่ในชื่อตัวเลือกหรือชื่อกลุ่ม */
export function filterOptions(options: ComboboxOption[], query: string, searchGroups = true) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return options;
  return options.filter((o) => {
    const haystack = normalize(searchGroups ? `${o.label} ${o.group ?? ""}` : o.label);
    return words.every((w) => haystack.includes(w));
  });
}

type Props = Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "name" | "role" | "type"> & {
  id: string;
  options: ComboboxOption[];
  /** value ของตัวเลือกที่เลือกไว้ ("" = ยังไม่เลือก) */
  value: string;
  onValueChange: (value: string) => void;
  /** ชื่อที่ส่งไปกับฟอร์ม (ค่าอยู่ใน hidden input) */
  name?: string;
  emptyMessage?: string;
  /** กรองข้อความที่พิมพ์ในช่องค้นหา (เช่น ให้เหลือเฉพาะตัวอักษร) */
  sanitize?: (raw: string) => string;
  /** เรียกทุกครั้งที่พิมพ์: true เมื่อมีตัวอักษรถูกตัดออกโดย sanitize */
  onInputFiltered?: (rejected: boolean) => void;
  /** เพิ่มตัวเลือกแรก (value "") เช่น "All types" ให้ล้างค่าที่เลือกไว้ได้ */
  allLabel?: string;
  /** false = ค้นหาจากชื่อตัวเลือกอย่างเดียว ไม่นับชื่อกลุ่ม */
  searchGroups?: boolean;
  /** false = พิมพ์ค้นหาได้โดยไม่ล้างค่าที่เลือกไว้ จนกว่าจะเลือกตัวเลือกใหม่ (ใช้กับตัวกรอง) */
  clearOnType?: boolean;
};

export function Combobox({
  id,
  options: baseOptions,
  allLabel,
  searchGroups = true,
  clearOnType = true,
  value,
  onValueChange,
  name,
  emptyMessage = "No results",
  sanitize,
  onInputFiltered,
  className,
  onBlur,
  onFocus,
  ...props
}: Props) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () => (allLabel ? [{ value: "", label: allLabel }, ...baseOptions] : baseOptions),
    [allLabel, baseOptions],
  );
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? "";

  const [query, setQuery] = useState(() => (value ? labelOf(value) : ""));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [place, setPlace] = useState({ up: false, maxHeight: MAX_LIST_HEIGHT });

  // ถ้าค่าถูกเปลี่ยนจากภายนอก (เช่น ล้างหลังกด Add) ให้ข้อความในช่องตามไปด้วย
  const emitted = useRef(value);
  useEffect(() => {
    if (value !== emitted.current) {
      emitted.current = value;
      setQuery(value ? labelOf(value) : "");
    }
  }, [value]);

  const selectedLabel = labelOf(value);
  // ถ้าช่องยังแสดงชื่อที่เลือกไว้ ให้แสดงตัวเลือกทั้งหมด
  const filterText = value && query === selectedLabel ? "" : query;
  const results = useMemo(() => filterOptions(options, filterText, searchGroups), [options, filterText, searchGroups]);

  function emit(next: string) {
    emitted.current = next;
    onValueChange(next);
  }

  function choose(option: ComboboxOption) {
    emit(option.value);
    setQuery(option.value ? option.label : "");
    setOpen(false);
    setActive(-1);
  }

  function measure() {
    const rect = inputRef.current?.getBoundingClientRect();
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

  function openList() {
    setOpen(true);
    setActive(Math.max(0, results.findIndex((o) => o.value === value)));
  }

  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) openList();
        else setActive((i) => Math.min(results.length - 1, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) openList();
        else setActive((i) => Math.max(0, i - 1));
        break;
      case "Enter":
        // ไม่ให้ Enter ส่งฟอร์มระหว่างเลือก
        e.preventDefault();
        if (open && results[active]) choose(results[active]);
        else if (!open) openList();
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        break;
    }
  }

  // จัดกลุ่มผลลัพธ์ตาม group โดยคงลำดับเดิมไว้
  const groups: { name?: string; items: { option: ComboboxOption; index: number }[] }[] = [];
  results.forEach((option, index) => {
    const last = groups[groups.length - 1];
    if (last && last.name === option.group) last.items.push({ option, index });
    else groups.push({ name: option.group, items: [{ option, index }] });
  });

  const activeId = open && results[active] ? `${listId}-opt-${active}` : undefined;

  return (
    <div className="relative">
      <input
        {...props}
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        autoComplete="off"
        value={query}
        className={cn(controlClass, "pr-11", className)}
        onChange={(e) => {
          const el = e.currentTarget;
          const raw = el.value;
          const next = sanitize ? sanitize(raw) : raw;
          onInputFiltered?.(next !== raw);
          if (sanitize && next !== raw) {
            // คืนตำแหน่ง cursor หลังตัดตัวอักษรที่ไม่อนุญาตออก
            const caret = sanitize(raw.slice(0, el.selectionStart ?? raw.length)).length;
            queueMicrotask(() => el.setSelectionRange(caret, caret));
          }
          setQuery(next);
          if (value && clearOnType) emit("");
          setOpen(true);
          setActive(0);
        }}
        onFocus={(e) => {
          e.currentTarget.select();
          openList();
          onFocus?.(e);
        }}
        onClick={() => {
          if (!open) openList();
        }}
        onBlur={(e) => {
          setOpen(false);
          // ถ้าเลือกไว้แล้ว ให้ช่องกลับมาแสดงชื่อเต็ม; ถ้ายังไม่ได้เลือก คงข้อความที่พิมพ์ไว้
          if (value) setQuery(selectedLabel);
          else if (allLabel) setQuery("");
          onBlur?.(e);
        }}
        onKeyDown={onKeyDown}
      />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-gray-text">
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
          <circle cx="9" cy="9" r="5.5" />
          <path d="m13 13 4 4" />
        </svg>
      </span>
      {name ? <input type="hidden" name={name} value={value} /> : null}

      <div
        ref={listRef}
        id={listId}
        role="listbox"
        hidden={!open}
        // กันไม่ให้ช่อง input เสีย focus ตอนคลิกตัวเลือก
        onMouseDown={(e) => e.preventDefault()}
        style={{ maxHeight: place.maxHeight }}
        className={cn("absolute inset-x-0 z-20 overflow-y-auto rounded-xl border border-border bg-pure-white p-1.5 shadow-picker", place.up ? "bottom-full mb-2" : "top-full mt-2")}
      >
        {results.length === 0 ? (
          <p className="px-3 py-2.5 text-sm text-gray-text">{emptyMessage}</p>
        ) : (
          groups.map((group, g) => {
            const items = group.items.map(({ option, index }) => {
              const selected = option.value === value && (option.value !== "" || Boolean(allLabel));
              return (
                <div
                  key={option.value}
                  id={`${listId}-opt-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={selected}
                  onClick={() => choose(option)}
                  onMouseMove={() => active !== index && setActive(index)}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-navy",
                    index === active && "bg-gray-bg",
                    selected && "bg-soft-peach font-semibold",
                  )}
                >
                  <span className="flex-1 [overflow-wrap:anywhere]">{option.label}</span>
                  {selected ? <span aria-hidden="true">✓</span> : null}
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
          })
        )}
      </div>
    </div>
  );
}

const PILL =
  "relative after:absolute after:inset-x-0 after:-inset-y-[5px] after:content-[''] inline-flex min-h-9 cursor-pointer items-center rounded-full border border-dashed border-gray-text/60 bg-pure-white px-3 text-xs font-semibold text-slate transition-colors hover:border-primary hover:bg-soft-peach hover:text-navy focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** ปุ่มเล็ก "+ Skill": กดแล้วเปลี่ยนเป็นช่องค้นหา Combobox เลือกแล้วกลับเป็นปุ่ม */
export function ComboboxPill({
  id,
  label,
  options,
  onValueChange,
  placeholder,
  searchPlaceholder = "Search…",
  emptyMessage,
}: {
  id: string;
  label: string;
  options: ComboboxOption[];
  onValueChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (!open && returnFocus.current) {
      returnFocus.current = false;
      button.current?.focus();
    }
  }, [open]);

  if (!open) {
    return (
      <button ref={button} type="button" aria-label={label} aria-haspopup="listbox" onClick={() => setOpen(true)} className={PILL}>
        {placeholder}
      </button>
    );
  }
  return (
    <div
      className="w-64 max-w-[calc(100vw-4rem)]"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          returnFocus.current = true;
          setOpen(false);
        }
      }}
    >
      <Combobox
        id={id}
        autoFocus
        aria-label={label}
        placeholder={searchPlaceholder}
        options={options}
        value=""
        emptyMessage={emptyMessage}
        onValueChange={(value) => {
          if (!value) return;
          returnFocus.current = true;
          onValueChange(value);
          setOpen(false);
        }}
        onBlur={() => setOpen(false)}
        className="min-h-9 py-1.5"
      />
    </div>
  );
}
