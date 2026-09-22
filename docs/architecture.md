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

## Environment strategy

นักพัฒนารัน Supabase local จาก migration เดียวกัน Remote project ใช้สำหรับ shared development ภายหลัง โดยแยก Development และ Production เมื่อขึ้นระบบจริง ห้ามใช้ production data ในเครื่องและห้ามให้ service-role key กับ browser
