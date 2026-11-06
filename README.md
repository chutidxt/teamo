# TEAMO

**See Talent. Build Teams.**

เว็บหาเพื่อนร่วมโปรเจกต์สำหรับนักศึกษา มจธ. (KMUTT) ช่วยให้นักศึกษาหาคนที่มีทักษะตรงกับตำแหน่งที่ทีมต้องการ ไม่ว่าจะเป็นงานแข่งขัน แฮกกาธอน หรือโปรเจกต์ส่วนตัว

## ทำอะไรได้บ้าง

- **สมัครด้วยอีเมลมหาวิทยาลัย** แล้วกรอกโปรไฟล์ ภาควิชา และ Skill ของตัวเอง
- **ค้นหาโปรเจกต์** กรองตามประเภท ตำแหน่ง และ Skill
- **สร้างโปรเจกต์** กำหนดตำแหน่งที่เปิดรับ จำนวนคน Skill ที่อยากได้ และวันปิดรับสมัคร
- **สมัครตำแหน่ง** พร้อมข้อความแนะนำตัว และติดตามสถานะใบสมัคร
- **เจ้าของโปรเจกต์รับหรือปฏิเสธผู้สมัคร** พร้อมให้เหตุผล คนที่ถูกรับจะเข้าเป็นสมาชิกทีมทันที

## เทคโนโลยี

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS 4
- **Backend:** Supabase (PostgreSQL, Auth, Row Level Security)

## วิธีรันในเครื่อง

ต้องมี Node.js 24 และ Docker Desktop

```sh
npm install
npm run db:start
npm run db:reset
cp .env.example .env.local
npm run dev
```

ใส่ค่า Publishable key ใน `.env.local` โดยดูจากคำสั่ง `npm run db:status`

`npm run db:reset` ใช้ตอนตั้งครั้งแรก หรือเมื่อตั้งใจล้างข้อมูลทดลองทั้งหมดเท่านั้น

### หลังดึงโค้ดใหม่ที่มี migration

```sh
npm run db:migrate
```

คำสั่งนี้เพิ่มเฉพาะ migration ใหม่ ข้อมูลทดลองในเครื่องยังอยู่ครบ ถ้า `supabase/config.toml` เปลี่ยน ให้รัน `npm run db:stop` แล้ว `npm run db:start` ใหม่ด้วย

| ที่อยู่ | ใช้ทำอะไร |
|---|---|
| http://localhost:3000 | เว็บ |
| http://127.0.0.1:55323 | Supabase Studio |
| http://127.0.0.1:55324 | กล่องอีเมลทดสอบ (ใช้ยืนยันอีเมลตอนสมัคร) |

เลิกใช้งานด้วย `npm run db:stop`

## โครงสร้างโปรเจกต์

```text
src/
├── app/          หน้าเว็บ
├── components/   ส่วนประกอบหน้าตาที่ใช้ร่วมกัน
├── lib/          การเชื่อมต่อ Supabase และฟังก์ชันช่วย
└── types/        ชนิดข้อมูลของฐานข้อมูล
supabase/
├── migrations/   ตาราง กฎ และสิทธิ์ของฐานข้อมูล
└── seed.sql      ข้อมูลตั้งต้น (ประเภทโปรเจกต์ ตำแหน่ง Skill คณะ/ภาควิชา)
```

## ทีมพัฒนา

| ชื่อ | GitHub |
|---|---|
| Max | [@chutidxt](https://github.com/chutidxt) |
| BigC | [@Tobiyoshi](https://github.com/Tobiyoshi) |
| Opal | [@orporpanggg](https://github.com/orporpanggg) |
