"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { controlClass } from "./field";

const MASK = "•";
/** เวลาที่ตัวอักษรล่าสุดจะแสดงก่อนกลายเป็นจุด */
const REVEAL_MS = 1000;

type Range = { start: number; end: number };

/** แปลงรหัสผ่านเป็นจุด โดยแสดงเฉพาะช่วงที่เพิ่งพิมพ์ (ถ้ามี) */
export function maskPassword(value: string, reveal: Range | null) {
  if (!reveal || reveal.end > value.length) return MASK.repeat(value.length);
  return MASK.repeat(reveal.start) + value.slice(reveal.start, reveal.end) + MASK.repeat(value.length - reveal.end);
}

/**
 * เทียบข้อความที่แสดง (จุด) ก่อนและหลังแก้ไข เพื่อหาค่ารหัสผ่านจริงใหม่
 * รองรับพิมพ์ ลบ วาง และตัด ได้ทุกตำแหน่งของ cursor
 */
export function applyMaskedEdit(prevValue: string, prevDisplay: string, nextDisplay: string) {
  const max = Math.min(prevDisplay.length, nextDisplay.length);
  let prefix = 0;
  while (prefix < max && prevDisplay[prefix] === nextDisplay[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < max - prefix &&
    prevDisplay[prevDisplay.length - 1 - suffix] === nextDisplay[nextDisplay.length - 1 - suffix]
  ) {
    suffix++;
  }
  const text = nextDisplay.slice(prefix, nextDisplay.length - suffix);
  const value = prevValue.slice(0, prefix) + text + prevValue.slice(prevValue.length - suffix);
  return { value, inserted: text ? { start: prefix, text } : null };
}

type Props = Omit<ComponentProps<"input">, "type" | "value" | "defaultValue" | "onChange" | "name"> & {
  /** ชื่อที่ส่งไปกับฟอร์ม (ค่าจริงอยู่ใน hidden input) */
  name: string;
  value: string;
  onValueChange: (value: string) => void;
};

export function PasswordInput({ name, value, onValueChange, className, onBlur, maxLength, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const [reveal, setReveal] = useState<Range | null>(null);
  // จอสัมผัส (มือถือ) ใช้ช่องรหัสผ่านของระบบ ซึ่งแสดงตัวล่าสุดชั่วขณะอยู่แล้ว
  // และไม่ให้คีย์บอร์ดจำรหัสผ่านเป็นคำศัพท์
  const [native, setNative] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<[number, number] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setNative(window.matchMedia("(pointer: coarse)").matches);
    return () => clearTimeout(timer.current);
  }, []);

  const masked = !visible && !native;
  const display = masked ? maskPassword(value, reveal) : value;

  // controlled input ที่เปลี่ยนค่าเองจะย้าย cursor ไปท้ายสุด จึงคืนตำแหน่งเดิมให้
  useLayoutEffect(() => {
    const el = inputRef.current;
    const sel = caret.current;
    caret.current = null;
    if (el && sel && document.activeElement === el) el.setSelectionRange(sel[0], sel[1]);
  }, [display]);

  function rememberCaret() {
    const el = inputRef.current;
    if (el) caret.current = [el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length];
  }

  function hideReveal() {
    clearTimeout(timer.current);
    rememberCaret();
    setReveal(null);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const next = e.currentTarget.value;
    rememberCaret();
    // กันไว้อีกชั้นนอกจาก maxLength ของ <input> (เช่น autofill ที่ไม่สน maxLength)
    const clamp = (s: string) => (maxLength !== undefined && maxLength >= 0 ? s.slice(0, maxLength) : s);
    if (!masked) {
      onValueChange(clamp(next));
      return;
    }

    const { value: edited, inserted } = applyMaskedEdit(value, display, next);
    const nextValue = clamp(edited);
    onValueChange(nextValue);
    clearTimeout(timer.current);
    // แสดงเฉพาะตอนพิมพ์ทีละตัว (ไม่แสดงตอนวางข้อความยาว)
    if (inserted && Array.from(inserted.text).length === 1 && nextValue === edited) {
      setReveal({ start: inserted.start, end: inserted.start + inserted.text.length });
      timer.current = setTimeout(hideReveal, REVEAL_MS);
    } else {
      setReveal(null);
    }
  }

  function toggle() {
    clearTimeout(timer.current);
    setReveal(null);
    setVisible((v) => !v);
    inputRef.current?.focus();
  }

  return (
    <div className="relative">
      <input
        {...props}
        ref={inputRef}
        maxLength={maxLength}
        type={native && !visible ? "password" : "text"}
        value={display}
        onChange={handleChange}
        onBlur={(e) => {
          if (reveal) hideReveal();
          onBlur?.(e);
        }}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        // ซ่อนปุ่มดวงตาของ Edge เพราะมีปุ่มของเราเองแล้ว
        className={cn(controlClass, "pr-12 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden", className)}
      />
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        onClick={toggle}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-gray-text hover:text-navy focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}

function EyeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.9" />
      <path d="M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.9 9.9 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="m2 2 20 20" />
    </svg>
  );
}
