"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function MobileMenu({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (menu.current?.open && !menu.current.contains(event.target as Node)) {
        menu.current.open = false;
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  return (
    <details
      ref={menu}
      className="relative md:hidden"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu.current?.open) {
          menu.current.open = false;
          menu.current.querySelector("summary")?.focus();
        }
      }}
      onClick={(event) => {
        if ((event.target as Element).closest("a") && menu.current) {
          menu.current.open = false;
        }
      }}
    >
      <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-lg px-3 text-xl text-navy hover:bg-gray-bg focus-visible:outline-2 focus-visible:outline-primary" aria-label="Toggle navigation menu">
        ☰
      </summary>
      <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-pure-white p-2 shadow-lg">
        {children}
      </div>
    </details>
  );
}
