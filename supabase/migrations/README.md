# Product migrations

ยังไม่มี migration ของ 10 ตารางผลิตภัณฑ์ โครง Docker/Supabase local ที่ตั้งไว้เป็น infrastructure เท่านั้น

ก่อนสร้าง schema ให้อ่าน [data contract](../../docs/data-contract.md) และ [open decisions](../../docs/open-decisions.md) แล้วรับงาน implementation ที่ระบุขอบเขตชัดเจน

สร้างไฟล์ด้วย `npx supabase migration new <description>` เพิ่ม migration ใหม่สำหรับการแก้ schema ที่ทีมใช้แล้ว ไม่แก้ย้อนหลัง migrations ของเพื่อน ตรวจ grants, RLS/database functions และ regenerate types ในงานเดียวกัน

เมื่อมี seed ที่ใช้ข้อมูลสมมติและทีมตรวจแล้ว ให้เพิ่ม `supabase/seed.sql` พร้อมเปิด `[db.seed]` ใน config ข้อมูล `docs/mock-data.json` ใช้เตรียม UI ไม่ใช่ seed หรือข้อมูลนักศึกษาจริง
