# Architecture

## ภาพรวม

```text
Browser → Next.js (src/) → Supabase API → RLS + database functions → 10 ตาราง
```

- **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4** ทำหน้าเว็บ ดึงข้อมูลฝั่ง server และรับฟอร์มผ่าน Server Actions
- **Supabase** เป็นทั้งฐานข้อมูล (Postgres), ระบบ login (Auth) และ API ที่สร้างจากตารางอัตโนมัติ
- **กฎทางธุรกิจและสิทธิ์อยู่ในฐานข้อมูล** (RLS, triggers, database functions) หน้าเว็บจึงข้ามกฎไม่ได้ การนับที่นั่งและการ Accept อยู่ใน transaction เดียว

ไม่มี backend server แยก และไม่ต้องเขียน API เอง

## โครงสร้างไฟล์

```text
src/
├── proxy.ts            ต่ออายุ session และส่งคนที่ยังไม่ login ไป /login
├── app/                หน้าเว็บ (ชื่อโฟลเดอร์ = URL)
│   ├── (auth)/         login, signup, forgot/reset password, onboarding
│   ├── (main)/         หน้าหลักที่มี Navbar และต้องมีโปรไฟล์แล้ว
│   └── auth/callback/  รับลิงก์จากอีเมล
├── components/ui/      ปุ่ม การ์ด badge ช่องกรอก
├── components/layout/  navbar, โลโก้
├── lib/supabase/       ตัวเชื่อม Supabase ฝั่ง server และ browser
├── lib/                auth helpers, แปล error (errors.ts), ตัวช่วย className (cn.ts)
└── types/              database.ts (สร้างอัตโนมัติ) และ app.ts
supabase/
├── migrations/         schema, กฎ, สิทธิ์, ฟังก์ชัน
└── seed.sql            ข้อมูลกลาง
```

## การทำงานของหน้าเว็บ

**อ่านข้อมูล:** `page.tsx` (Server Component) เรียก `createClient()` จาก `@/lib/supabase/server` แล้ว query ตารางหรือ view → Supabase ตรวจสิทธิ์ด้วย RLS → ส่งข้อมูลกลับมาเป็น HTML

**บันทึกข้อมูล:** ฟอร์มส่งไป Server Action (`actions.ts`) → เรียก `supabase.rpc(...)` หรือ insert/update ที่ RLS อนุญาต → ถ้าผิดกฎจะได้รหัส error กลับมา แปลเป็นข้อความภาษาอังกฤษด้วยฟังก์ชันใน `src/lib/errors.ts`

**สิทธิ์การเข้าหน้า:**
- ยังไม่ login → `proxy.ts` ส่งไป `/login`
- login แล้วแต่ยังไม่มีโปรไฟล์ → `(main)/layout.tsx` ส่งไป `/onboarding`

## Source of truth

- Schema และกฎ: `supabase/migrations/` (ถ้าเอกสารไม่ตรง ให้เชื่อ migration)
- ชื่อข้อมูล, views, ฟังก์ชัน, รหัส error: [data-contract.md](data-contract.md)
- กฎของผลิตภัณฑ์: [product-scope.md](product-scope.md) และ [open-decisions.md](open-decisions.md)
- หน้าตา: [design-system.md](design-system.md) และ `src/app/globals.css`
- ข้อมูลตัวอย่างสำหรับทำหน้าจอ: [mock-data.json](mock-data.json)

## Environment

แต่ละคนรัน Supabase บนเครื่องตัวเองผ่าน Docker ตาม [คู่มือ local](local-development.md) ข้อมูลแต่ละเครื่องแยกกัน แต่ใช้ migrations ชุดเดียวกัน ถ้าจะขึ้น Supabase cloud ให้ทีมตกลงกันก่อน และห้ามใช้ secret/service-role key ในหน้าเว็บ

## Authentication email

Supabase Auth owns accounts, confirmation tokens and sessions. Email delivery uses local Mailpit or configured Resend Custom SMTP. Confirmation and recovery templates link to /auth/confirm; a POST, sent automatically by the page with a Continue fallback, verifies the one-time token before creating a session; a scanner GET does not. Legacy PKCE links remain supported by /auth/callback. See [setup and testing](auth-email.md). No email-delivery dependency is added to Next.js.

Microsoft sign-in uses the same Supabase Auth sessions and `/auth/callback` PKCE exchange. A Server Action starts the Azure provider with the `email` scope. Entra restricts the app to the KMUTT tenant; the existing database signup hook continues to restrict email domains. See [Microsoft setup and verification](auth-microsoft.md).
