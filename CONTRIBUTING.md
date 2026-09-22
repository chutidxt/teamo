# Contributing to Teamo

## ก่อนเขียนโค้ด

1. ดึง `main` ล่าสุดและสร้าง branch จาก `main`
2. เลือก issue ที่มี acceptance criteria ชัดเจน
3. ถ้างานแตะเรื่องใน `docs/open-decisions.md` ให้หยุดและตกลงกับทีมก่อน
4. ให้ AI อ่าน `AGENTS.md` และเอกสารที่เกี่ยวข้องก่อนแก้ไฟล์

ชื่อ branch ใช้รูปแบบ `type/short-description` เช่น `feat/project-browse` หรือ `fix/application-limit`

## ระหว่างพัฒนา

- แยก PR ให้ทำเรื่องเดียวและเล็กพอที่จะ review ได้
- ใช้ component ใน `src/components/ui` ก่อนสร้างรูปแบบใหม่
- แก้ schema ด้วย migration ใหม่ ห้ามแก้ฐานข้อมูล remote ด้วยมือ
- ห้าม commit `.env.local`, token, service-role key หรือข้อมูลนักศึกษาจริง
- เพิ่มหรือแก้ test เมื่อเปลี่ยน business rule

## ก่อนเปิด Pull Request

```bash
npm run check
npm run build
```

กรอก PR template ให้ครบ แนบภาพก่อน/หลังสำหรับงาน UI และระบุ migration สำหรับงานฐานข้อมูล ต้องมี reviewer อย่างน้อย 1 คนก่อน merge และใช้ squash merge เพื่อให้ประวัติอ่านง่าย
