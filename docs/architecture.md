# Architecture

## Technology baseline

- Next.js App Router + strict TypeScript
- Tailwind CSS v4 + local shadcn-compatible UI components
- Supabase Postgres, Auth, Row Level Security และ database functions
- Vitest สำหรับ business-rule tests
- GitHub Actions สำหรับ format, lint, typecheck, test และ build

## Boundaries

```text
UI (src/app, src/components)
  → application logic (src/lib)
    → Supabase client (src/lib/supabase)
      → RLS + database functions + 10 public tables
```

ใช้ Server Component เป็นค่าเริ่มต้น อ่านข้อมูลใกล้ route ที่ใช้ และแยก mutation ที่ต้องตรวจสิทธิ์ออกจาก UI การตัดสินใบสมัครเรียก database function เพื่อให้การนับที่นั่งและการ Accept เป็น transaction เดียว

## Source of truth

- Product rules: `docs/product-scope.md` และ `docs/open-decisions.md`
- Database: migration ตามลำดับใน `supabase/migrations`
- UI tokens: `src/app/globals.css`
- Reusable UI: `src/components/ui`
- Generated database contract: `src/types/database.ts`

## MVP implementation

Auth ใช้ Supabase email/password ตาม ADR-001 และ `src/proxy.ts` ต่ออายุ session ทุก mutation อยู่ใน Server Actions พร้อมตรวจ Zod และตรวจผู้ใช้ซ้ำ จากนั้น RLS/database functions ตรวจสิทธิ์อีกชั้น ไม่ใช้ service-role key ใน application runtime

`save_profile` บันทึกโปรไฟล์กับ Skill ใน transaction เดียว; `create_project`/`save_project` บันทึกโปรเจกต์ ตำแหน่ง และ Skill ใน transaction เดียว ใช้ constraint trigger แบบ deferred ตรวจ `1 owner + sum(required_count) <= max_members` จากสถานะสุดท้ายของ transaction จึงแก้หลายตำแหน่งพร้อมกันได้

การรับและยกเลิกใบสมัครล็อก project → position → application ก่อนตรวจสถานะซ้ำ การรับคนจึงไม่เกินที่นั่งแม้มีคำขอพร้อมกัน สมาชิกอ่านผ่าน `team_members` ซึ่งตรวจสิทธิ์เจ้าของหรือผู้ที่มีใบสมัคร ACCEPTED; `position_counts` เปิดเผยเฉพาะจำนวน ไม่มีรายชื่อหรือข้อมูลติดต่อ

CI แยก `quality` (format/lint/types/PGlite/build) และ `integration` (Supabase local + browser E2E) ฐาน demo ชื่อ `teamo-example` แยกพอร์ต 47321–47327 จากฐานเดิม ใช้ข้อมูลสมมติเท่านั้น ดู `docs/demo-guide.md`

## Environment strategy

นักพัฒนารัน Supabase local จาก migration เดียวกัน Remote project ใช้สำหรับ shared development ภายหลัง โดยแยก Development และ Production เมื่อขึ้นระบบจริง ห้ามใช้ production data ในเครื่องและห้ามให้ service-role key กับ browser
