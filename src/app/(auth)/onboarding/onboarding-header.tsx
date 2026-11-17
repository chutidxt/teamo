import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

const TOTAL_STEPS = 2;

/** หัวหน้า onboarding: ป้ายขั้นตอน แถบความคืบหน้าสีส้ม และหัวข้อที่มีเส้นเน้นด้านซ้าย */
export function OnboardingHeader({ step, title, description }: { step: number; title: string; description: string }) {
  return (
    <header className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Badge tone="brand">
          Step {step} of {TOTAL_STEPS}
        </Badge>
        <div aria-hidden="true" className="flex flex-1 gap-1.5">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < step ? "bg-primary" : "bg-border")} />
          ))}
        </div>
      </div>
      <div className="border-l-4 border-primary pl-4">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-1 text-gray-text">{description}</p>
      </div>
    </header>
  );
}
