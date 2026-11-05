import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">ไม่พบหน้านี้</h1>
      <ButtonLink href="/" variant="outline">
        กลับหน้าแรก
      </ButtonLink>
    </main>
  );
}
