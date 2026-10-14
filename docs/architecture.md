# Architecture

## สถานะ

เอกสารนี้เป็นแนวทางสำหรับเริ่มพัฒนา เจ้าของมอบหมายงานตั้ง Supabase local ผ่าน Docker แล้วเมื่อ 15 ตุลาคม 2026 จึงมี config/CLI กลางตาม [คู่มือ local](local-development.md) ยังไม่มีโค้ดแอปหรือ SQL migrations ของผลิตภัณฑ์ งานฟีเจอร์เริ่มเมื่อแบ่งงานและอนุญาต implementation ส่วนนั้น

## Technology baseline

- Next.js App Router + strict TypeScript
- Tailwind CSS และ UI components ที่ใช้ร่วมกัน
- Supabase Postgres, Auth, Row Level Security และ database functions
- Business-rule tests และ GitHub Actions เมื่อเริ่มมีโค้ด

โครง local ใช้ Node.js 24 (อ้างอิง 24.18.0), Supabase CLI 2.121.0 และ Postgres 17 ตาม package/config ที่ commit ส่วน dependencies/scripts ของแอปและ CI จะกำหนดในงานตั้ง Next.js ที่มอบหมายภายหลัง

## Boundaries

หน้าเว็บ → application logic → Supabase → RLS/database functions → 10 public tables

ใช้ Server Component เป็นค่าเริ่มต้น อ่านข้อมูลใกล้ route ที่ใช้ และตรวจสิทธิ์ในฐานข้อมูล การนับที่นั่งและการ Accept ต้องอยู่ใน transaction เดียว

## Source of truth

- Product rules: `docs/product-scope.md` และ `docs/open-decisions.md`
- Requirement ต้นทาง: `docs/reference/TEAMO_PROJECT_CONTEXT.md`
- UI direction: `docs/design-system.md`
- ชื่อข้อมูลและจุดส่งต่อระหว่างส่วน: [data-contract.md](data-contract.md); ใช้ [mock-data.json](mock-data.json) สำหรับพัฒนาหน้าจอคู่ขนานก่อนเชื่อมข้อมูลจริง

เมื่อเริ่ม implementation ให้ใช้ SQL migrations ใน `supabase/migrations` เป็นต้นทาง schema (ตอนนี้มีเพียงคำแนะนำ ยังไม่มี SQL), `src/app/globals.css` สำหรับ tokens, `src/components/ui` สำหรับ UI กลาง และ `src/types/database.ts` สำหรับ generated database types เส้นทาง `src/` เหล่านี้ยังไม่มีในโฟลเดอร์ปัจจุบัน

## Environment strategy

นักพัฒนาใช้ stack `teamo-local` ผ่านคำสั่งใน [คู่มือ local](local-development.md) โดยข้อมูลแต่ละเครื่องแยกกันและใช้ migrations ชุดเดียวกันเมื่อมี schema จริง การใช้ remote project ให้ทีมตกลงร่วมกันและแยก Development/Production ก่อนขึ้นระบบจริง ห้ามใช้ production data ในเครื่องและห้ามให้ service-role key กับ browser
