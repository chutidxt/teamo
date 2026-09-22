# Teamo

เว็บแอปสำหรับนักศึกษา KMUTT เพื่อค้นหาโปรเจกต์ เลือกตำแหน่งที่เหมาะกับทักษะ และสมัครร่วมทีมผ่านกระบวนการที่เจ้าของโปรเจกต์ตรวจสอบได้

## เริ่มต้นใน 5 นาที

ต้องมี Node.js 20.9+ และ Docker Desktop (ใช้เมื่อรัน Supabase ในเครื่อง)

```bash
git clone <repository-url>
cd teamo
npm ci
cp .env.example .env.local
npm run dev
```

เปิด `http://localhost:3000` เพื่อดูเว็บ หากต้องใช้ฐานข้อมูลในเครื่อง:

```bash
npm run db:start
npm run db:reset
npm run db:types
```

นำค่าที่คำสั่ง `db:start` แสดงไปใส่ใน `.env.local` ห้าม commit key จริงทุกชนิด

## คำสั่งหลัก

| คำสั่ง             | ใช้ทำอะไร                                |
| ------------------ | ---------------------------------------- |
| `npm run dev`      | เปิดเว็บสำหรับพัฒนา                      |
| `npm run check`    | ตรวจ format, lint, type และ test ทั้งหมด |
| `npm run build`    | ตรวจว่า production build สำเร็จ          |
| `npm run db:start` | เปิด Supabase local                      |
| `npm run db:reset` | สร้างฐานข้อมูลใหม่จาก migration และ seed |
| `npm run db:types` | สร้าง TypeScript types จาก schema ล่าสุด |

## โครงสร้างสำคัญ

```text
src/app/                     หน้าและ route ของ Next.js
src/components/ui/           UI primitives ที่ใช้ซ้ำทั้งระบบ
src/lib/                     business rules และ integrations
supabase/migrations/         schema ที่เป็น source of truth
docs/                        product, architecture และข้อตกลงทีม
.cursor/rules/               กติกา AI ที่ผูกกับชนิดไฟล์
.cursor/skills/teamo-ui/     workflow รักษาความสม่ำเสมอของ UI
.github/                     CI และ template สำหรับงานทีม
```

## สิ่งที่ต้องอ่านก่อนเริ่มงาน

1. [ขอบเขตและหลักของผลิตภัณฑ์](docs/product-scope.md)
2. [สถาปัตยกรรม](docs/architecture.md)
3. [Design system](docs/design-system.md)
4. [เรื่องที่ทีมยังต้องตัดสินใจ](docs/open-decisions.md)
5. [วิธีร่วมพัฒนา](CONTRIBUTING.md)

กติกาหลัก: ผู้ใช้ต้องสมัคร **ตำแหน่งในโปรเจกต์** ผ่าน Application ไม่ได้ Join Project โดยตรง และสมาชิกทีมอนุมานจาก Application ที่มีสถานะ `ACCEPTED`
