-- Demo-only fictional department. NOT an official KMUTT department list.
-- Apply only to a disposable development database. D-008 remains unresolved.
insert into public.departments(department_id,department_name,faculty_name)
values('10000000-0000-4000-8000-000000000001','ภาควิชาตัวอย่างสำหรับ Demo','คณะสมมติ (ข้อมูลทดสอบ)')
on conflict do nothing;
