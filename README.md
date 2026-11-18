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

การขึ้นเว็บที่ `teamo.chutidxt.com`: ดู [คู่มือ hosted demo](docs/deployment.md)

ต้องมี Node.js 24 และ Docker Desktop (เปิดไว้ก่อนรันคำสั่ง)

### ตั้งครั้งแรก

```sh
npm install
npm run db:start
cp .env.example .env.local
npm run dev
```

`db:start` ครั้งแรกจะสร้างฐานข้อมูลจาก migrations และใส่ข้อมูลตั้งต้นจาก `seed.sql` ให้เอง แล้วใส่ค่า Publishable key ใน `.env.local` โดยดูจากคำสั่ง `npm run db:status`

| ที่อยู่ | ใช้ทำอะไร |
|---|---|
| http://localhost:3000 | เว็บ |
| http://127.0.0.1:55323 | Supabase Studio |
| http://127.0.0.1:55324 | กล่องอีเมลทดสอบ (ใช้ยืนยันอีเมลตอนสมัคร) |

เลิกใช้งานด้วย `npm run db:stop` ข้อมูลยังอยู่

### หลังดึงโค้ดใหม่

```sh
npm install
npm run db:migrate
```

`db:migrate` เพิ่มเฉพาะ migration ที่ยังไม่มี ข้อมูลทดลองในเครื่องยังอยู่ครบ ถ้า `supabase/config.toml` เปลี่ยน ให้รัน `npm run db:stop` แล้ว `npm run db:start` ก่อน

### ล้างฐานข้อมูลทดลอง

```sh
npm run db:reset
```

⚠️ **คำสั่งนี้ลบข้อมูลทั้งหมดในฐานข้อมูลบนเครื่อง** (บัญชี โปรไฟล์ โปรเจกต์ ใบสมัคร) แล้วสร้างใหม่จาก migrations และ `seed.sql` ใช้เฉพาะตอนตั้งใจล้างข้อมูลทดลองเท่านั้น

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

### Authentication email

[Setup and test signup, confirmation, resend, login and password recovery](docs/auth-email.md). Local automated tests use Mailpit; the [hosted demo](docs/deployment.md) uses Supabase Custom SMTP with Gmail. Resend setup is documented as an alternative.
