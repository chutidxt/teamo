import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "slate" | "outline" | "muted" | "ghost" | "danger" | "dangerOutline" | "neutralOutline";
type Size = "md" | "sm" | "icon";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-pure-white hover:bg-light-orange focus-visible:outline-navy",
  secondary: "bg-navy text-pure-white hover:bg-navy/85 focus-visible:outline-primary",
  slate: "bg-slate text-pure-white hover:bg-slate/85 focus-visible:outline-primary",
  outline: "border border-navy bg-pure-white text-navy hover:bg-gray-bg focus-visible:outline-primary",
  muted: "border border-border bg-pure-white text-gray-text hover:bg-gray-bg focus-visible:outline-primary",
  ghost: "text-navy hover:bg-gray-bg focus-visible:outline-primary",
  danger: "bg-danger text-pure-white hover:bg-danger/85 focus-visible:outline-navy",
  dangerOutline: "border border-danger bg-pure-white text-danger hover:bg-danger/10 focus-visible:outline-primary",
  neutralOutline: "border border-gray-text/40 bg-pure-white text-navy hover:border-danger/50 hover:bg-danger/10 hover:text-danger focus-visible:outline-primary",
};

const sizes: Record<Size, string> = {
  md: "",
  sm: "min-h-9 px-3 text-xs",
  icon: "size-11 px-0",
};

type Style = { variant?: Variant; size?: Size };

export function Button({ variant = "primary", size = "md", type = "button", className, ...props }: ComponentProps<"button"> & Style) {
  return <button type={type} className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}

export function ButtonLink({ variant = "primary", size = "md", className, ...props }: ComponentProps<typeof Link> & Style) {
  const disabled = props["aria-disabled"] === true || props["aria-disabled"] === "true";
  return <Link className={cn(base, variants[variant], sizes[size], className)} tabIndex={disabled ? -1 : props.tabIndex} {...props} />;
}
