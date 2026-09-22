# Teamo — Project Context and Complete Feature Scope

> เอกสารนี้ใช้เป็น Context สำหรับเริ่มแชทใหม่เกี่ยวกับโปรเจกต์ **Teamo**  
> อ้างอิงจาก `TEAMO_CHENDIAGRAM_LATEST.drawio.png` เวอร์ชันล่าสุด ณ วันที่ 21 กันยายน 2026  
> หากข้อมูลในเอกสารนี้ขัดกับ Diagram หรือ Requirement เวอร์ชันใหม่กว่า ให้ยึดเวอร์ชันใหม่กว่าเป็นหลัก

## 1. ภาพรวมโครงการ

**Teamo** คือเว็บแอปพลิเคชันสำหรับนักศึกษา KMUTT ใช้ค้นหาโปรเจกต์และสมัครเข้าร่วมทีมตามตำแหน่งและทักษะที่เหมาะสม เช่น Frontend Developer, Backend Developer หรือ UI/UX Designer

ปัญหาที่ระบบต้องการแก้:

- นักศึกษาหาเพื่อนร่วมทีมที่มีทักษะตรงกับงานได้ยาก
- โปรเจกต์หนึ่งต้องการหลายตำแหน่งและแต่ละตำแหน่งต้องการคนไม่เท่ากัน
- การประกาศแค่ “ต้องการสมาชิก 3 คน” ไม่สามารถบอกได้ว่าต้องการคนทำหน้าที่ใด
- เจ้าของโปรเจกต์ต้องมีข้อมูลผู้สมัครและทักษะเพื่อใช้ตัดสินใจ
- ต้องป้องกันการเข้าร่วมทีมโดยตรงโดยไม่ได้รับการอนุมัติจากเจ้าของโปรเจกต์

กลุ่มผู้ใช้หลักคือ **นักศึกษา KMUTT** และระบบอยู่ในขอบเขต MVP สำหรับโปรเจกต์วิชา Web Programming + Database ของนักศึกษาปี 2 ทีมพัฒนา 3 คน

## 2. แนวคิดหลักของระบบ

ผู้ใช้ไม่ได้ Join Project ทันที แต่ต้องทำตาม Flow นี้:

```text
เข้าสู่ระบบด้วยอีเมลมหาวิทยาลัย
→ สร้างโปรไฟล์และระบุทักษะ
→ ค้นหาหรือเลือกโปรเจกต์
→ ดูตำแหน่งที่เปิดรับ
→ เลือกตำแหน่ง
→ ส่งใบสมัคร
→ เจ้าของโปรเจกต์ตรวจสอบผู้สมัคร
→ Accept หรือ Reject
→ ถ้า Accepted จึงถือว่าเป็นสมาชิกทีมในตำแหน่งนั้น
```

แกนกลางของระบบคือ:

```text
USER → APPLICATION → PROJECT_POSITION → PROJECT
```

## 3. ขอบเขตฐานข้อมูลจาก Chen Diagram ล่าสุด

Diagram มี **8 Entity** และเมื่อนำความสัมพันธ์ M:N ไปสร้าง Junction Table จะมี **10 Tables**

### 3.1 Entity จำนวน 8 ตัว

1. `DEPARTMENT`
2. `USER`
3. `PROJECT`
4. `PROJECT_TYPE`
5. `APPLICATION`
6. `PROJECT_POSITION`
7. `POSITION`
8. `SKILL`

### 3.2 Table จำนวน 10 ตาราง

1. `departments`
2. `users`
3. `project_types`
4. `projects`
5. `positions`
6. `project_positions`
7. `applications`
8. `skills`
9. `user_skills` — Junction Table ของ USER กับ SKILL
10. `project_position_skills` — Junction Table ของ PROJECT_POSITION กับ SKILL

Relationship แบบ 1:N ไม่ต้องสร้างตารางแยก แต่ใช้ Foreign Key ที่ฝั่ง N

## 4. Entity และข้อมูลที่เก็บ

### 4.1 DEPARTMENT

เก็บข้อมูลภาควิชาและคณะของนักศึกษา

```text
department_id      PK
department_name
faculty_name
```

ความสัมพันธ์:

```text
DEPARTMENT 1 — BELONGS_TO — N USER
```

หนึ่ง Department มี User ได้หลายคน แต่ User หนึ่งคนสังกัด Department เดียว

### 4.2 USER

เก็บข้อมูลผู้ใช้งานที่เป็นนักศึกษา KMUTT

```text
user_id            PK
email
student_id
first_name
last_name
bio
contact_info
department_id      FK
```

ข้อกำหนดสำคัญ:

- ใช้อีเมลมหาวิทยาลัยในการเข้าสู่ระบบ
- `email` และ `student_id` ต้องไม่ซ้ำ
- `contact_info` เป็นข้อความอิสระ ไม่บังคับว่าเป็น LINE, Facebook หรือช่องทางใดช่องทางหนึ่ง
- User สามารถเป็นเจ้าของ Project และเป็นผู้สมัครใน Project อื่นได้
- สิทธิ์ Project Owner เกิดจากการเป็นผู้สร้าง Project ไม่จำเป็นต้องมีตาราง Role แยกใน MVP

### 4.3 PROJECT_TYPE

เก็บประเภทของโปรเจกต์เป็นข้อมูลกลาง

```text
project_type_id    PK
type_name
```

ตัวอย่าง:

- `GENERAL` — โปรเจกต์อิสระ
- `COMPETITION` — โปรเจกต์สำหรับการแข่งขัน

ความสัมพันธ์:

```text
PROJECT N — TYPE_OF — 1 PROJECT_TYPE
```

แยกเป็น Entity เพื่อควบคุมชื่อประเภทให้เป็นมาตรฐาน ใช้กรองข้อมูลได้ และเพิ่มประเภทภายหลังได้โดยไม่แก้โครงสร้าง `PROJECT`

### 4.4 PROJECT

เก็บข้อมูลภาพรวมของโปรเจกต์

```text
project_id         PK
owner_id           FK → USER
project_type_id    FK → PROJECT_TYPE
title
description
max_members
deadline
project_status
```

ความสัมพันธ์:

```text
USER 1 — CREATES — N PROJECT
PROJECT N — TYPE_OF — 1 PROJECT_TYPE
PROJECT 1 — HAS_POSITION — N PROJECT_POSITION
```

Project ทุกอันต้องมี Owner และ Project Type

### 4.5 POSITION

เก็บชื่อตำแหน่งมาตรฐานที่นำกลับมาใช้กับหลายโปรเจกต์ได้

```text
position_id        PK
position_name
```

ตัวอย่าง:

- Frontend Developer
- Backend Developer
- UI/UX Designer
- Database Developer

`POSITION` เป็นแม่แบบหรือตำแหน่งกลาง ส่วน `PROJECT_POSITION` คือการเปิดรับตำแหน่งนั้นในโปรเจกต์หนึ่งจริง ๆ

### 4.6 PROJECT_POSITION

เก็บตำแหน่งที่ Project แต่ละอันเปิดรับ

```text
project_position_id   PK
project_id            FK → PROJECT
position_id           FK → POSITION
required_count
position_status
```

ความสัมพันธ์:

```text
PROJECT 1 — HAS_POSITION — N PROJECT_POSITION
PROJECT_POSITION N — OF_TYPE — 1 POSITION
PROJECT_POSITION M — PREFERS_SKILL — N SKILL
```

ตัวอย่าง:

```text
Project: Teamo
├── Frontend Developer ต้องการ 1 คน
├── Backend Developer ต้องการ 2 คน
└── UI/UX Designer ต้องการ 1 คน
```

เหตุผลที่ต้องมีทั้ง `POSITION` และ `PROJECT_POSITION`:

- `POSITION` เก็บชื่อกลาง เช่น Backend Developer
- `PROJECT_POSITION` เก็บว่า Project ไหนเปิดตำแหน่งนั้น ต้องการกี่คน และยังเปิดรับหรือไม่
- โปรเจกต์หลายอันใช้ Position เดียวกันได้โดยไม่สร้างชื่อซ้ำ
- ตำแหน่งเดียวกันในแต่ละโปรเจกต์กำหนดจำนวนคนและ Skill ต่างกันได้

### 4.7 APPLICATION

เก็บใบสมัครของ User ที่สมัครไปยัง Project Position

```text
application_id       PK
user_id              FK → USER
project_position_id  FK → PROJECT_POSITION
message
application_status
applied_at
accepted_at
```

ความสัมพันธ์:

```text
USER 1 — SUBMITS — N APPLICATION
APPLICATION N — APPLIES_FOR — 1 PROJECT_POSITION
```

Application ต้องระบุทั้งผู้สมัครและตำแหน่งที่สมัคร จึงไม่มีการสมัครเข้า Project แบบไม่เลือกตำแหน่ง

### 4.8 SKILL

เก็บรายการทักษะกลาง

```text
skill_id            PK
skill_name
```

ตัวอย่าง:

- React
- JavaScript
- Node.js
- MySQL
- Python
- Figma

ความสัมพันธ์:

```text
USER M — HAS_SKILL — N SKILL
PROJECT_POSITION M — PREFERS_SKILL — N SKILL
```

`HAS_SKILL` มี Attribute คือ `skill_level` เพราะระดับทักษะเป็นคุณสมบัติของ “User คนหนึ่งต่อ Skill หนึ่ง” ไม่ใช่ของ Skill โดยตรง

## 5. ฟีเจอร์ทั้งหมดของระบบ

### 5.1 Authentication และการเข้าใช้งาน

- สมัครหรือเข้าสู่ระบบด้วยอีเมลมหาวิทยาลัย KMUTT
- ตรวจสอบรูปแบบ Domain ของอีเมลมหาวิทยาลัย
- ป้องกันอีเมลและรหัสนักศึกษาซ้ำ
- ออกจากระบบ
- จำกัดการเข้าถึงหน้าจัดการเฉพาะผู้ที่เข้าสู่ระบบแล้ว

> Diagram เก็บข้อมูลผู้ใช้ แต่ไม่ได้กำหนดวิธี Authentication โดยละเอียด วิธี Login จริงต้องเลือกตอนพัฒนา เช่น Google OAuth หรือระบบอีเมล/รหัสผ่าน

### 5.2 จัดการโปรไฟล์ผู้ใช้

- ดูโปรไฟล์ของตนเอง
- แก้ไขชื่อ นามสกุล Bio และช่องทางติดต่อ
- แสดงรหัสนักศึกษา อีเมล ภาควิชา และคณะ
- เลือก Department
- เพิ่ม Skill ลงในโปรไฟล์
- ระบุ `skill_level` ของแต่ละ Skill
- แก้ไขระดับหรือลบ Skill ของตนเอง
- ดูโปรไฟล์และ Skill ของผู้สมัครเพื่อประกอบการตัดสินใจ

### 5.3 ค้นหาและดูโปรเจกต์

- ดูรายการ Project ที่เปิดรับ
- ดูรายละเอียด Project
- ดูชื่อและข้อมูลเจ้าของ Project
- ดู Project Type
- ดูจำนวนสมาชิกสูงสุด
- ดู Deadline และ Project Status
- ดูตำแหน่งทั้งหมดที่ Project เปิดรับ
- ดูจำนวนที่ต้องการของแต่ละตำแหน่ง
- ดู Position Status ว่าเปิดหรือปิดรับ
- ดู Skill ที่ตำแหน่งนั้นต้องการหรือให้ความสำคัญ

ฟิลเตอร์ที่ทำได้จากข้อมูลใน Diagram โดยไม่เพิ่ม Entity:

- ค้นหาด้วยชื่อ Project
- กรองตาม Project Type
- กรองตาม Project Status
- กรองตาม Position
- กรองตาม Skill
- กรองตาม Deadline
- กรองตาม Department ของเจ้าของ Project หากจำเป็น

### 5.4 สร้างและจัดการ Project

- สร้าง Project
- กำหนด Title และ Description
- เลือก Project Type
- กำหนด `max_members`
- กำหนด Deadline
- กำหนด Project Status
- แก้ไขข้อมูล Project ของตนเอง
- ปิดหรือยกเลิก Project
- ดู Project ที่ตนเองสร้าง
- ป้องกัน User ที่ไม่ใช่ Owner แก้ไข Project

### 5.5 จัดการตำแหน่งที่เปิดรับ

- Owner เพิ่มตำแหน่งใน Project
- เลือกตำแหน่งจากรายการ `POSITION` กลาง
- กำหนด `required_count`
- กำหนด `position_status`
- เพิ่ม Skill ที่ต้องการให้กับแต่ละ Project Position
- แก้ไขจำนวนคนหรือ Skill ของตำแหน่ง
- เปิดหรือปิดรับเฉพาะตำแหน่งได้โดยไม่ต้องปิดทั้ง Project
- ลบตำแหน่งที่ยังไม่มี Application ได้
- แสดงจำนวนที่รับแล้วและจำนวนที่ยังขาด โดยคำนวณจาก Application ที่ Accepted

### 5.6 สมัครเข้าร่วมโปรเจกต์

- User เปิดรายละเอียด Project
- เลือก Project Position ที่ยังเปิดรับ
- ตรวจสอบ Skill ที่ตำแหน่งต้องการ
- เขียนข้อความแนะนำตัวใน `message`
- ส่ง Application
- ระบบบันทึก `applied_at`
- สถานะเริ่มต้นเป็น `PENDING`
- User ดูสถานะใบสมัครของตนเอง
- User ยกเลิกใบสมัครที่ยังไม่ถูกตัดสินได้ หากกำหนดสถานะ `CANCELLED`

ระบบต้องตรวจสอบก่อนสมัคร:

- Project ต้องยังเปิดรับและไม่เกิน Deadline
- Project Position ต้องเป็นสถานะเปิดรับ
- ผู้สมัครต้องไม่ใช่ Owner ของ Project เดียวกัน
- ผู้สมัครต้องยังไม่ได้เป็นสมาชิกของ Project นั้น
- ต้องไม่ส่งใบสมัครซ้ำตามกฎที่กำหนด
- หากยึด Requirement ว่า “ไม่มี Skill ที่ตรงไม่ควรสมัครได้” ต้องตรวจว่าผู้สมัครมีอย่างน้อยหนึ่ง Skill ที่ตำแหน่งกำหนด

### 5.7 Applicant Board สำหรับเจ้าของ Project

- Owner ดูรายการผู้สมัครของ Project ตนเอง
- แยกหรือกรองผู้สมัครตาม Project Position
- แสดงชื่อ Bio ช่องทางติดต่อ Department และ Skill Level ของผู้สมัคร
- ดูข้อความแนะนำตัวและวันที่สมัคร
- ดู Application Status
- Accept Application
- Reject Application
- บันทึก `accepted_at` เมื่อ Accept
- ป้องกันบุคคลที่ไม่ใช่ Owner ตัดสินใบสมัคร
- ป้องกัน Accept เกินจำนวน `required_count`

Applicant Board เป็นหน้า UI ที่ Query จาก `APPLICATION`, `USER`, `USER_SKILL`, `SKILL`, `PROJECT_POSITION` และ `POSITION` ไม่ต้องมี Table ชื่อ Applicant Board

### 5.8 ติดตามผลการสมัคร

- User ดูใบสมัครทั้งหมดของตนเอง
- แสดง Project และ Position ที่สมัคร
- แสดงวันที่สมัคร
- แสดงสถานะ `PENDING`, `ACCEPTED`, `REJECTED` หรือ `CANCELLED`
- แสดงวันที่ได้รับการยอมรับเมื่อสถานะเป็น `ACCEPTED`

### 5.9 สมาชิกทีมและ My Projects

- แสดงโปรเจกต์ที่ User เป็นเจ้าของ
- แสดงโปรเจกต์ที่ User ได้รับการ Accept
- แสดงสมาชิกของ Project
- แสดงตำแหน่งของสมาชิกแต่ละคน
- แสดงช่องทางติดต่อของสมาชิกเพื่อให้ทีมติดต่อกันภายนอกระบบ

ใน MVP ไม่ต้องมี `MEMBER` Table เพราะสมาชิกอนุมานจาก:

```text
APPLICATION.application_status = ACCEPTED
```

ตำแหน่งของสมาชิกหาได้จาก `APPLICATION → PROJECT_POSITION → POSITION`

### 5.10 ข้อมูลกลาง

- รายการ Department สำหรับเลือกในโปรไฟล์
- รายการ Project Type สำหรับเลือกตอนสร้าง Project
- รายการ Position สำหรับเลือกตอนเปิดรับตำแหน่ง
- รายการ Skill สำหรับเลือกในโปรไฟล์และตำแหน่ง

ข้อมูลกลางสามารถ Seed ไว้ในฐานข้อมูลก่อนใช้งาน ไม่จำเป็นต้องสร้างหน้า Admin เต็มรูปแบบใน MVP

## 6. สถานะที่แนะนำ

### 6.1 Project Status

```text
DRAFT
OPEN
FULL
CLOSED
COMPLETED
CANCELLED
```

### 6.2 Position Status

```text
OPEN
FULL
CLOSED
```

### 6.3 Application Status

```text
PENDING
ACCEPTED
REJECTED
CANCELLED
```

ค่าจริงที่ใช้ต้องตกลงให้ชัดและใช้ชื่อเดียวกันทั้ง Frontend, Backend และ Database

## 7. Business Rules และ Constraint สำคัญ

### 7.1 จำนวนสมาชิก

เจ้าของ Project นับเป็นสมาชิกหนึ่งคน:

```text
1 Owner + SUM(project_positions.required_count) <= projects.max_members
```

จำนวน Application ที่ `ACCEPTED` ของแต่ละ Project Position ต้องไม่เกิน `required_count`

### 7.2 การสมัครซ้ำ

Diagram รองรับการมี Application หลายใบ แต่ระบบต้องกำหนดกฎเพิ่มเพื่อไม่ให้จำนวนทีมสับสน

กฎที่แนะนำสำหรับ MVP:

```text
User หนึ่งคนมีใบสมัครที่ Active ได้ไม่เกิน 1 ใบต่อ 1 Project
```

ดังนั้น User จะสมัครหลาย Project ได้ แต่ไม่ควรสมัครหลาย Position ภายใน Project เดียวกันพร้อมกัน หากต้องการเปลี่ยน Position ให้ยกเลิกใบเดิมก่อน

อย่างน้อยต้องป้องกัน Application ซ้ำด้วย Unique Constraint ที่เหมาะสม เช่น:

```text
UNIQUE(user_id, project_position_id)
```

หากต้องบังคับหนึ่ง Active Application ต่อ Project จะต้องตรวจผ่าน Backend Transaction หรือปรับ Schema ให้รองรับ Constraint ดังกล่าว

### 7.3 การตรวจ Skill ก่อนสมัคร

Relationship ใช้ชื่อ `PREFERS_SKILL` แต่ Requirement ล่าสุดจากอาจารย์มีแนวโน้มว่า User ที่ไม่มี Skill ตรงไม่ควรสมัครได้ จึงต้องตกลงความหมายให้ชัด:

- ถ้า Skill เป็นเพียง Preferred: ไม่มี Skill ตรงก็สมัครได้
- ถ้า Skill เป็น Required: ต้องมี Skill ตรงอย่างน้อยหนึ่งรายการจึงสมัครได้

จนกว่าจะยืนยัน ให้ Backend แยก Validation นี้เป็นกฎที่เปิดหรือแก้ไขได้ง่าย และอย่าเปลี่ยนชื่อ/ความหมายเองโดยไม่ถาม

### 7.4 สิทธิ์การจัดการ

- Owner เท่านั้นที่แก้ไข Project และ Project Position ของตนเองได้
- Owner เท่านั้นที่ Accept หรือ Reject Application ใน Project ของตนเองได้
- User แก้ไขได้เฉพาะ Profile, Skill และ Application ของตนเอง
- ผู้สมัครไม่สามารถสมัคร Project ที่ตนเองเป็น Owner

### 7.5 ความถูกต้องของข้อมูล

- ห้ามมี Project ที่ไม่มี Owner หรือ Project Type
- ห้ามมี Project Position ที่ไม่มี Project หรือ Position
- ห้ามมี Application ที่ไม่มี User หรือ Project Position
- `required_count` และ `max_members` ต้องเป็นจำนวนบวก
- Deadline ต้องไม่ย้อนก่อนวันที่สร้าง Project
- ชื่อ Skill, Position, Project Type และ Department ควรไม่ซ้ำในรูปแบบเดียวกัน
- การ Accept ต้องทำใน Transaction เพื่อป้องกัน Owner สองคำขอรับคนเกินจำนวนพร้อมกัน

## 8. หน้าจอหลักของ MVP

1. Login / University Email Verification
2. Project Browse / Home
3. Project Detail
4. User Profile
5. Edit Profile and Skills
6. Create Project
7. Edit Project
8. Manage Project Positions
9. Apply for Position
10. My Applications
11. My Projects
12. Applicant Board
13. Applicant Detail
14. Team Members

สามารถรวมบางหน้าจอเพื่อลด Scope ได้ เช่น Applicant Detail เป็น Modal และ Manage Positions อยู่ในหน้า Edit Project

## 9. Query สำคัญที่ระบบควรทำได้

- ค้นหา Project ที่ยังเปิดรับ
- ค้นหา Project ตาม Type, Position หรือ Skill
- แสดง Position ทั้งหมดของ Project พร้อมจำนวนที่รับแล้วและยังขาด
- แสดง Application ทั้งหมดของ User
- แสดง Applicant ทั้งหมดของ Project โดยจัดกลุ่มตาม Position
- แสดง Skill และ Skill Level ของผู้สมัคร
- แสดงสมาชิกทีมจาก Application ที่ Accepted
- แสดง Project ที่ User เป็น Owner หรือเป็นสมาชิก

## 10. สิ่งที่ไม่อยู่ใน Diagram และไม่ควรสมมุติว่าเป็น MVP

ฟีเจอร์ต่อไปนี้ยังไม่มีข้อมูลรองรับใน Diagram ล่าสุด หากต้องการเพิ่มต้องวิเคราะห์ผลต่อ Entity/Table และ Scope ก่อน:

- Chat ภายในระบบ
- Notification Table หรือระบบแจ้งเตือนเต็มรูปแบบ
- Comment หรือ Review
- Rating ผู้ใช้
- อัปโหลดไฟล์ผลงานหรือ Portfolio
- Tag แยกจาก Skill
- Course Entity
- Bookmark/Favorite
- ระบบแนะนำทีมด้วย AI
- Admin Dashboard เต็มรูปแบบ
- ระบบแบ่งงานหรือ Task Management หลังรวมทีม

การแจ้งเตือนแบบข้อความชั่วคราวใน UI ทำได้โดยไม่เพิ่ม Table แต่ถ้าต้องเก็บประวัติ Notification จะต้องเพิ่มโครงสร้างข้อมูล

## 11. จุดที่ต้องถามผู้ใช้หรืออาจารย์ก่อนเปลี่ยนระบบ

1. Skill ของ Position เป็น `Preferred` หรือ `Required` กันแน่
2. User สมัครหลาย Position ใน Project เดียวกันพร้อมกันได้หรือไม่
3. เมื่อ Accepted แล้ว ใบสมัครอื่นของ User ใน Project เดียวกันต้องถูกยกเลิกอัตโนมัติหรือไม่
4. Owner สามารถเพิ่ม Position ใหม่เองได้หรือเลือกได้เฉพาะรายการกลาง
5. Project ประเภท Competition ต้องมี Business Rule ต่างจาก General อย่างไร
6. ระบบ Login จะใช้ Google OAuth ของมหาวิทยาลัยหรืออีเมล/รหัสผ่าน
7. หลัง Deadline ระบบเปลี่ยน Status อัตโนมัติหรือ Owner เป็นผู้ปิด

## 12. สรุปสำหรับแชทใหม่

เมื่อช่วยงาน Teamo ให้ยึดหลักต่อไปนี้:

- ชื่อโปรเจกต์คือ **Teamo** ไม่ใช่ ProjectMate
- Scope คือเว็บหาเพื่อนทำ Project/Competition สำหรับนักศึกษา KMUTT
- User ต้องสมัคร “Project Position” ผ่าน Application ไม่ Join Project โดยตรง
- Project Owner เป็นผู้ตรวจสอบและ Accept/Reject ผู้สมัคร
- `POSITION` คือรายการชื่อตำแหน่งกลาง
- `PROJECT_POSITION` คือตำแหน่งที่ Project หนึ่งเปิดรับจริง พร้อมจำนวนและสถานะ
- สมาชิกทีมอนุมานจาก Application ที่ `ACCEPTED` ไม่สร้าง Member Table ใน MVP
- Diagram ล่าสุดมี 8 Entity และเมื่อนำไปสร้างฐานข้อมูลมี 10 Tables
- รักษา Scope ให้เหมาะกับทีม Beginner 3 คน
- อย่าเพิ่ม Entity หรือฟีเจอร์นอก Diagram โดยไม่อธิบายผลกระทบต่อข้อจำกัด 8–10 Tables
- หาก Requirement เรื่อง Skill หรือการสมัครหลาย Position ยังไม่ชัด ต้องถามก่อนตัดสินใจแทนผู้ใช้
