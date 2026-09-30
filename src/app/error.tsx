"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main id="main" className="mx-auto max-w-xl space-y-5 px-5 py-20">
      <h1 className="text-2xl font-bold">โหลดข้อมูลไม่สำเร็จ</h1>
      <p className="text-muted-foreground leading-7">
        ตรวจการเชื่อมต่อฐานข้อมูล แล้วลองอีกครั้ง ข้อมูลที่บันทึกแล้วจะยังอยู่
      </p>
      <Button onClick={reset}>ลองอีกครั้ง</Button>
    </main>
  );
}
