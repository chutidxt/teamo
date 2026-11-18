import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "slate" | "outline" | "ghost" | "danger" | "dangerOutline" | "neutralOutline";
type Size = "md" | "sm";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-pure-white hover:bg-light-orange",
  secondary: "bg-navy text-pure-white hover:bg-navy/85",
  slate: "bg-slate text-pure-white hover:bg-slate/85",
  outline: "border border-navy bg-pure-white text-navy hover:bg-gray-bg",
  ghost: "text-navy hover:bg-gray-bg",
  danger: "bg-danger text-pure-white hover:bg-danger/85",
  dangerOutline: "border border-danger bg-pure-white text-danger hover:bg-danger/10",
  neutralOutline: "border border-gray-text/40 bg-pure-white text-navy hover:border-danger/50 hover:bg-danger/10 hover:text-danger",
};

const sizes: Record<Size, string> = {
  md: "",
  sm: "min-h-9 px-3 text-xs",
};

type Style = { variant?: Variant; size?: Size };

export function Button({ variant = "primary", size = "md", className, ...props }: ComponentProps<"button"> & Style) {
  return <button className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}

export function ButtonLink({ variant = "primary", size = "md", className, ...props }: ComponentProps<typeof Link> & Style) {
  return <Link className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}
