"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { controlClass } from "./field";

export type ComboboxOption = {
  value: string;
  label: string;
  /** หัวข้อกลุ่มที่แสดงเหนือผลลัพธ์ และค้นหาได้ด้วย เช่น ชื่อคณะ */
  group?: string;
};

const normalize = (s: string) => s.normalize("NFC").toLocaleLowerCase().trim();

/** ตรงเมื่อทุกคำที่พิมพ์อยู่ในชื่อตัวเลือกหรือชื่อกลุ่ม */
export function filterOptions(options: ComboboxOption[], query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return options;
  return options.filter((o) => {
    const haystack = normalize(`${o.label} ${o.group ?? ""}`);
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
};

export function Combobox({
  id,
  options,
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
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? "";

  const [query, setQuery] = useState(() => labelOf(value));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  // ถ้าค่าถูกเปลี่ยนจากภายนอก (เช่น ล้างหลังกด Add) ให้ข้อความในช่องตามไปด้วย
  const emitted = useRef(value);
  useEffect(() => {
    if (value !== emitted.current) {
      emitted.current = value;
      setQuery(labelOf(value));
    }
  }, [value]);

  const selectedLabel = labelOf(value);
  // ถ้าช่องยังแสดงชื่อที่เลือกไว้ ให้แสดงตัวเลือกทั้งหมด
  const filterText = value && query === selectedLabel ? "" : query;
  const results = useMemo(() => filterOptions(options, filterText), [options, filterText]);

  function emit(next: string) {
    emitted.current = next;
    onValueChange(next);
  }

  function choose(option: ComboboxOption) {
    emit(option.value);
    setQuery(option.label);
    setOpen(false);
    setActive(-1);
  }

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
          if (value) emit("");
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
        className="absolute inset-x-0 top-full z-20 mt-2 max-h-72 overflow-y-auto rounded-xl border border-border bg-pure-white p-1.5 shadow-picker"
      >
        {results.length === 0 ? (
          <p className="px-3 py-2.5 text-sm text-gray-text">{emptyMessage}</p>
        ) : (
          groups.map((group, g) => {
            const items = group.items.map(({ option, index }) => {
              const selected = option.value === value;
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
