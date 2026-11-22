import Link from "next/link";
import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="70 20 690 660" className={cn("size-9", className)} aria-hidden="true">
      <rect x="85" y="135" width="568" height="220" rx="52" className="fill-primary" />
      <rect x="275" y="250" width="200" height="415" rx="48" className="fill-primary" />
      <path
        d="M275 355 Q425 380 475 590 L475 617 Q475 665 427 665 L323 665 Q275 665 275 617 Z"
        className="fill-navy"
        opacity="0.06"
      />
      <circle cx="226" cy="248" r="78" className="fill-warm-white" />
      <circle cx="538" cy="248" r="78" className="fill-warm-white" />
      <circle cx="263" cy="244" r="42" className="fill-navy" />
      <circle cx="574" cy="244" r="42" className="fill-navy" />
      <circle cx="286" cy="225" r="8" className="fill-warm-white" />
      <circle cx="597" cy="225" r="8" className="fill-warm-white" />
      <line x1="640" y1="48" x2="628" y2="100" strokeWidth="24" strokeLinecap="round" className="stroke-primary" />
      <line x1="724" y1="97" x2="682" y2="132" strokeWidth="24" strokeLinecap="round" className="stroke-primary" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2 rounded-lg font-bold text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" aria-label="TEAMO หน้าแรก">
      <LogoMark />
      <span className="text-lg tracking-wide">TEAMO</span>
    </Link>
  );
}
