import { LogoMark } from "@/components/layout/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden items-center justify-center bg-soft-peach md:flex">
        <LogoMark className="size-48" />
      </div>
      <div className="flex items-center justify-center bg-gray-bg px-6 py-12">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
