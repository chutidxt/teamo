"use client";

import type { Ref } from "react";
import { cn } from "@/lib/cn";

export function FilterTabs({ label, options, value, onChange, wrap = true }: {
  label: string;
  options: { value: string; label: string; count: number; ref?: Ref<HTMLButtonElement> }[];
  value: string;
  onChange: (value: string) => void;
  wrap?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex border-b border-border", wrap ? "flex-wrap gap-x-6" : "gap-6 overflow-x-auto")}>
      {options.map((option) => (
        <button key={option.value} ref={option.ref} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}
          className={cn("flex min-h-12 items-center gap-2 border-b-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-navy", !wrap && "shrink-0", value === option.value ? "border-primary text-navy" : "border-transparent text-gray-text")}>
          {option.label}<span className="text-xs text-gray-text">{option.count}</span>
        </button>
      ))}
    </div>
  );
}
