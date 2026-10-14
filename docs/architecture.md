# Architecture

## สถานะ

เอกสารนี้เป็นแนวทางสำหรับเริ่มพัฒนา โฟลเดอร์ปัจจุบันยังไม่มีโค้ดแอป migration หรือ configuration ของเครื่องมือ ทีมจะเพิ่มเมื่อแบ่งงานและเริ่ม implementation

## Technology baseline

- Next.js App Router + strict TypeScript
- Tailwind CSS และ UI components ที่ใช้ร่วมกัน
- Supabase Postgres, Auth, Row Level Security และ database functions
- Business-rule tests และ GitHub Actions เมื่อเริ่มมีโค้ด

ทีมกำหนดเวอร์ชัน dependencies และ scripts ในงานตั้งค่าโปรเจกต์ร่วมกัน

## Boundaries

หน้าเว็บ → application logic → Supabase → RLS/database functions → 10 public tables

ใช้ Server Component เป็นค่าเริ่มต้น อ่านข้อมูลใกล้ route ที่ใช้ และตรวจสิทธิ์ในฐานข้อมูล การนับที่นั่งและการ Accept ต้องอยู่ใน transaction เดียว

## Source of truth

- Product rules: `docs/product-scope.md` และ `docs/open-decisions.md`
- Requirement ต้นทาง: `docs/reference/TEAMO_PROJECT_CONTEXT.md`
- UI direction: `docs/design-system.md`
- ชื่อข้อมูลและจุดส่งต่อระหว่างส่วน: [data-contract.md](data-contract.md); ใช้ [mock-data.json](mock-data.json) สำหรับพัฒนาหน้าจอคู่ขนานก่อนเชื่อมข้อมูลจริง

เมื่อเริ่ม implementation ให้ใช้ migration ใน `supabase/migrations` เป็นต้นทาง schema, `src/app/globals.css` สำหรับ tokens, `src/components/ui` สำหรับ UI กลาง และ `src/types/database.ts` สำหรับ generated database types เส้นทางเหล่านี้ยังไม่มีในโฟลเดอร์ปัจจุบัน

## Environment strategy

เมื่อเริ่มงานฐานข้อมูล ให้นักพัฒนาใช้ Supabase local จาก migration เดียวกัน การใช้ remote project ให้ทีมตกลงร่วมกันและแยก Development/Production ก่อนขึ้นระบบจริง ห้ามใช้ production data ในเครื่องและห้ามให้ service-role key กับ browser
