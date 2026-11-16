import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

// autofill:* ทับพื้นหลังสีฟ้า/เหลืองที่เบราว์เซอร์ใส่ให้ช่องที่กรอกอัตโนมัติ (เช่นรหัสผ่านที่บันทึกไว้ในหน้า Log in)
// focus ring ใช้ ring-inset ให้วาดอยู่ภายในกรอบช่อง: ring แบบปกติวาดออกนอกช่อง
// และ Chrome บางเครื่อง (โดยเฉพาะเมื่อตั้ง display scaling 125%/150%) ลบไม่หมดตอนออกจากช่อง ทำให้เหลือเส้นส้มค้าง
export const controlClass =
  "autofill:shadow-[inset_0_0_0_1000px_var(--color-pure-white)] autofill:[-webkit-text-fill-color:var(--color-navy)] w-full rounded-lg border border-border bg-pure-white px-4 py-3 text-sm text-navy placeholder:text-gray-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary/20 disabled:bg-gray-bg aria-invalid:border-danger aria-invalid:focus:ring-danger/20 aria-invalid:border-danger aria-invalid:focus:ring-danger/20";

/** id ของข้อความ hint/error ใต้ช่อง ใช้กับ aria-describedby */
export const describedById = (htmlFor: string) => `${htmlFor}-desc`;

export function Field({
  label,
  htmlFor,
  hint,
  error,
  mark,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  mark?: "required" | "optional";
  /** แสดงเครื่องหมาย * หลังชื่อช่อง */
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-navy">
        {label}
        {mark === "required" && (
          <>
            <span aria-hidden="true" className="ml-0.5 text-danger">
              *
            </span>
            <span className="sr-only"> (required)</span>
          </>
        )}
        {mark === "optional" && <span className="ml-1 font-normal text-gray-text">(optional)</span>}
        {required ? (
          <>
            <span aria-hidden="true" className="ml-0.5 text-danger">
              *
            </span>
            <span className="sr-only"> (required)</span>
          </>
        ) : null}
      </label>
      {children}
      <div id={describedById(htmlFor)} aria-live="polite">
        {error ? (
          <p id={`${htmlFor}-error`} role="alert" className="text-xs font-semibold text-danger">
          {error}
        </p>
        ) : hint ? (
          <p className="text-xs text-gray-text">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClass, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(controlClass, "min-h-28", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(controlClass, "teamo-select min-h-12 cursor-pointer rounded-xl disabled:cursor-not-allowed", className)} {...props} />;
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}
