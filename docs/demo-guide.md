# ทดลอง Teamo กับเพื่อนร่วมทีม

ตัวอย่าง MVP นี้ใช้ Next.js กับ Supabase จริง ครบ flow สมัครตำแหน่ง → เจ้าของพิจารณา → สมาชิกจากใบสมัครที่ ACCEPTED ไม่มีการ Join Project โดยตรงและไม่มี members table

## เริ่มตัวอย่าง

ต้องมี Node.js ตาม `.nvmrc` และ Docker Desktop ที่เปิด engine อยู่

```bash
npm ci
npm run demo:start
npm run demo:seed
npm run dev
```

Windows ที่เรียก npm ไม่ได้ให้ใช้ `npm.cmd` แทน หาก Docker ไม่อยู่ใน PATH ให้เพิ่มโฟลเดอร์ `resources/bin` ของ Docker Desktop ให้ terminal นี้ก่อนเริ่ม demo โดยไม่เปิด Docker API แบบไม่มี TLS

เปิด [เว็บ](http://localhost:3000) และ [Supabase Studio ของ demo](http://127.0.0.1:47323) ฐาน demo ชื่อ `teamo-example` ใช้ API 47321, Postgres 47322 และกล่องอีเมล local 47324 แยกจากฐาน `teamo` เดิมที่ใช้พอร์ต 46321–46327 ไม่ใช้ `db:reset` กับฐานเดิมเพื่อรันตัวอย่าง

`demo:seed` สร้างบัญชีสมมติและโปรเจกต์ตัวอย่าง 3 โปรเจกต์ เขียน publishable key ลง `.env.local` และคีย์ทดสอบ local ลง `.env.e2e.local` ซึ่ง Git ไม่เก็บ หาก `.env.local` ชี้ฐานอื่น script จะหยุดเพื่อรักษาไฟล์เดิม

## บัญชีสมมติสำหรับทดลอง

ทุกบัญชีด้านล่างใช้รหัสผ่าน demo `TeamoDemo!2026` ไม่ใช่บัญชีของนักศึกษาจริง และไม่ควรสร้างบัญชีนี้ใน production

- เจ้าของ: `demo.teamo.owner@mail.kmutt.ac.th`
- ผู้สมัคร: `demo.teamo.applicant@mail.kmutt.ac.th`
- ผู้สมัครอีกคน: `demo.teamo.other@mail.kmutt.ac.th`

รายการภาควิชาใน demo เป็นชื่อสมมติที่มีคำว่า Demo ไม่ใช่ข้อมูลทางการของ KMUTT

## ทดลองครบเส้นทางใน 10 นาที

1. เปิดสอง browser profiles หรือหน้าต่างปกติกับ incognito เพื่อแยก session ของเจ้าของและผู้สมัคร
2. เข้าบัญชีเจ้าของ ไปสร้างโปรเจกต์ ใส่เป้าหมาย เลือกตำแหน่งและ Skill ตั้ง deadline ในอนาคต จำนวนรับรวมเจ้าของต้องไม่เกินขนาดทีม
3. เข้าบัญชีผู้สมัคร แก้โปรไฟล์และ Skill แล้วค้นหาชื่อโปรเจกต์หรือกรองตำแหน่ง
4. เปิดรายละเอียด เลือกตำแหน่ง และส่งข้อความแนะนำตัว ดูสถานะรอพิจารณาในใบสมัครของฉัน
5. กลับบัญชีเจ้าของ เปิด Applicant Board ดู Bio และระดับ Skill แล้วรับเข้าทีมหรือปฏิเสธ
6. เมื่อได้รับเลือก ผู้สมัครดูโปรเจกต์ใน My Projects และช่องทางติดต่อในสมาชิกทีมได้
7. ลองรับผู้สมัครมากกว่าที่นั่ง หรือใช้ผู้สมัครเปิดหน้าแก้โปรเจกต์: ระบบต้องกันไว้ทั้ง UI และ database
8. ลองใบสมัครอีกใบที่ยัง PENDING แล้วกดยกเลิก เปลี่ยนสถานะเป็น CANCELLED ได้เฉพาะเจ้าของใบสมัคร

หากสมัครบัญชีใหม่ อีเมลยืนยันอยู่ที่ [กล่องอีเมล local](http://127.0.0.1:47324) ไม่มีการส่งไปยังอีเมลจริง เมื่อยืนยันแล้วจึงสร้างโปรไฟล์ได้

## การทดสอบ

```bash
npm run check
npm run build
npm run test:e2e
```

`check` ตรวจ format/lint/types และ business/database tests ด้วย PostgreSQL แบบ PGlite ซึ่งจำลองเฉพาะ schema Auth และ role เพื่อทดสอบ migration/RLS โดยไม่ต้องมี Docker ส่วน E2E ใช้ Supabase local จริงและ browser รวมถึงคำขอรับผู้สมัครพร้อมกันสองคำขอสำหรับหนึ่งที่นั่ง จึงไม่ได้ใช้ PGlite ยืนยัน concurrency

E2E ต้องรัน `demo:start` และ `demo:seed` ก่อน ใช้ Chrome ที่ติดตั้งใน Windows หรือ Chromium ที่ Playwright ติดตั้งใน CI ถ้าใช้เครื่องอื่นให้ตั้ง `CI=1` และรัน `npx playwright install chromium` ผลและภาพอยู่ใน `work/` ไม่เข้า Git สามารถรันซ้ำได้ โดยข้อมูลทดสอบเพิ่มเติมจะมีชื่อไม่ซ้ำ

Windows ที่บล็อก native SWC จะใช้ webpack กับ compiler WebAssembly อัตโนมัติใน `scripts/next.mjs`; เครื่องที่โหลด native compiler ได้ใช้ Next.js ตามปกติ เวอร์ชัน SWC ต้องตรงกับ Next.js เพราะเส้นทาง WebAssembly ใช้ตัวเลือกภายในของ Next.js ที่ล็อกเวอร์ชันไว้

## สิ่งที่เพื่อนควรอ่าน

- [ขอบเขต](product-scope.md) และ [เรื่องที่ยังต้องตัดสินใจ](open-decisions.md)
- [การเลือก auth สำหรับ demo](adr/001-demo-auth.md)
- [สถาปัตยกรรม](architecture.md) และ [design system](design-system.md)
- `src/app/actions.ts`: validation และ mutation
- `supabase/migrations/202610010001_mvp_workflows.sql`: RLS, capacity, transaction และสมาชิกทีม
- `tests/e2e/`: ตัวอย่างการทดสอบทั้งระบบ

ตัวอย่างนี้ยังใช้ค่าชั่วคราวของ D-002–D-010 โดยเฉพาะสิทธิ์อ่านโปรไฟล์และโปรเจกต์ ต้องให้ทีมยืนยันก่อนใช้ข้อมูลนักศึกษาจริงหรือเปิดใช้งาน production
