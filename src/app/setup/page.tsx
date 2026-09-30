import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
export default function Setup() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-5 py-12">
      <PageHeading
        eyebrow="LET’S GET STARTED"
        title="พร้อมเชื่อมต่อพื้นที่ของทีม"
        description="หน้าตาเว็บพร้อมแล้ว เหลือเชื่อมฐานข้อมูลเพื่อใช้งานโปรไฟล์และโปรเจกต์จริง"
      />
      <Card>
        <CardContent className="space-y-5 p-6">
          <h2 className="text-lg font-semibold">สำหรับผู้ตั้งค่าโปรเจกต์</h2>
          <ol className="list-decimal space-y-4 pl-5 text-sm leading-7">
            <li>
              เปิด Supabase สำหรับพัฒนา แล้วใช้ migration ตามลำดับและ seed ตาม
              README
            </li>
            <li>
              สร้าง .env.local จาก .env.example และใส่ Project URL กับ
              publishable key ของ Supabase
            </li>
            <li>
              เปิดยืนยันอีเมล ตั้ง URL กลับมาที่ /auth/callback และเริ่มเว็บใหม่
            </li>
          </ol>
          <p className="text-muted-foreground text-sm">
            รายการภาควิชารอทีมยืนยัน สำหรับ demo ใช้ข้อมูลสมมติจาก fixture
            ที่แยกไว้
          </p>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            กลับหน้าแรก
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
