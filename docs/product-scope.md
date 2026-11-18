# Product scope

Teamo คือเว็บหาเพื่อนร่วมโปรเจกต์สำหรับนักศึกษา KMUTT ขอบเขตปัจจุบันเป็น MVP สำหรับทีมพัฒนา 3 คน

## Core flow

```text
Sign up (KMUTT email) → Profile + skills → Browse project → Choose open position
→ Submit application → Owner accepts/rejects → Accepted applicant becomes a member
```

แกนข้อมูลคือ `USER → APPLICATION → PROJECT_POSITION → PROJECT`

## MVP capabilities

- Authentication ด้วย email/password หรือ Microsoft ผ่านองค์กร KMUTT เฉพาะอีเมลนักศึกษา KMUTT ที่ยืนยันแล้ว ลืมรหัสผ่านได้ และต้องล็อกอินก่อนเข้าทุกหน้า
- โปรไฟล์ ภาควิชา ช่องทางติดต่อ Skill และ Skill Level
- ค้นหา/กรองโปรเจกต์ตามประเภท สถานะ ตำแหน่ง Skill และ deadline
- เจ้าของสร้างและแก้ไขโปรเจกต์กับตำแหน่งที่เปิดรับ
- ผู้ใช้สมัครตำแหน่งและติดตามสถานะใบสมัคร
- Applicant Board สำหรับเจ้าของในการ Accept/Reject แบบไม่เกินจำนวนรับ (Reject ต้องใส่เหตุผล) และดูโปรไฟล์ผู้สมัคร
- My Projects, My Applications และรายชื่อสมาชิกที่ accepted

## Data boundary

MVP มี 10 ตาราง: `departments`, `users`, `project_types`, `projects`, `positions`, `project_positions`, `applications`, `skills`, `user_skills`, `project_position_skills`

ไม่เพิ่ม Member, Chat, Notification, Comment, Rating, Portfolio, Course, Bookmark, AI recommendation หรือ Admin Dashboard โดยไม่ผ่านการทบทวน scope ก่อน
