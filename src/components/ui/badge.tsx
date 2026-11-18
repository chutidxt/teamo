import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "brand" | "success" | "successOutline" | "danger" | "dark";

const tones: Record<Tone, string> = {
  neutral: "bg-gray-bg text-navy",
  brand: "bg-soft-peach text-primary",
  success: "bg-success/10 text-success",
  successOutline: "border border-success bg-pure-white text-success",
  danger: "bg-danger/10 text-danger",
  dark: "bg-navy text-pure-white",
};

export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold", tones[tone], className)}
      {...props}
    />
  );
}

// สีของ badge ตามสถานะ
export function statusTone(status: string | null | undefined): Tone {
  switch (status) {
    case "OPEN":
      return "brand";
    case "ACCEPTED":
      return "success";
    case "REJECTED":
    case "CANCELLED":
      return "danger";
    case "FILLED":
    case "CLOSED":
    case "COMPLETED":
      return "dark";
    default:
      return "neutral";
  }
}
