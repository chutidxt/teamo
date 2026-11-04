# Product migrations

migration ของ 10 ตารางสร้างแล้ว (4 พฤศจิกายน 2026): `..._create_tables`, `..._business_rules`, `..._security`, `..._functions` ดูคำอธิบายที่ [data contract](../../docs/data-contract.md)

ก่อนสร้าง schema ให้อ่าน [data contract](../../docs/data-contract.md) และ [open decisions](../../docs/open-decisions.md) แล้วรับงาน implementation ที่ระบุขอบเขตชัดเจน

สร้างไฟล์ด้วย `npx supabase migration new <description>` เพิ่ม migration ใหม่สำหรับการแก้ schema ที่ทีมใช้แล้ว ไม่แก้ย้อนหลัง migrations ของเพื่อน ตรวจ grants, RLS/database functions และ regenerate types ในงานเดียวกัน

ข้อมูลกลาง (ประเภทโปรเจกต์ ตำแหน่ง Skill คณะ/ภาควิชา) อยู่ใน `supabase/seed.sql` และรันทุกครั้งที่ `npm run db:reset` ข้อมูล `docs/mock-data.json` ใช้เตรียม UI ไม่ใช่ seed หรือข้อมูลนักศึกษาจริง
