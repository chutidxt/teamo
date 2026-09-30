import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl space-y-5 px-5 py-20">
      <p className="text-primary font-semibold">404</p>
      <h1 className="text-3xl font-bold">ไม่พบหน้านี้</h1>
      <p className="text-muted-foreground">
        โปรเจกต์หรือหน้าที่คุณกำลังหาอาจถูกลบแล้ว
      </p>
      <Link className={buttonVariants()} href="/projects">
        ไปค้นหาโปรเจกต์
      </Link>
    </main>
  );
}
