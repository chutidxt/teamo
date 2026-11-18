import { BanIcon, CheckIcon } from "@/components/ui/icons";

export function EndedNotice({ status }: { status: "COMPLETED" | "CANCELLED" }) {
  const completed = status === "COMPLETED";
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${completed ? "border-success/35 bg-success/10" : "border-danger/35 bg-danger/5"}`}>
      {completed ? <CheckIcon className="mt-0.5 size-5 shrink-0 text-success" /> : <BanIcon className="mt-0.5 size-5 shrink-0 text-danger" />}
      <p><strong className="font-semibold">This project is {completed ? "completed" : "cancelled"}.</strong> Its status and decisions are locked; applications below are for reference.</p>
    </div>
  );
}
