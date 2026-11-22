# ข้อตกลงข้อมูลร่วมกัน

เอกสารนี้อธิบายฐานข้อมูลที่สร้างแล้วใน `supabase/migrations/` และวิธีที่หน้าเว็บอ่าน/เขียนข้อมูล ถ้าเอกสารกับ migration ไม่ตรงกัน **ให้ถือ migration เป็นหลัก** แล้วแก้เอกสารนี้

ฐานข้อมูลอ้างอิง ER diagram ที่ส่งอาจารย์ตอน Progress 1 ปรับเฉพาะจุดที่ Supabase ต้องการ (UUID และ `project_position_id`)

## หลักทั่วไป

- ชื่อตารางและฟิลด์ใช้ `snake_case`
- **ID ทุกตารางเป็น UUID** และสุ่มใหม่ทุกครั้งที่ `npm run db:reset` จึง**ห้าม hardcode ID ในโค้ด** ให้ดึงรายการจากตารางเสมอ
- `users.user_id` คือ id เดียวกับบัญชี login ใน Supabase Auth (`auth.users.id`)
- วันที่/เวลาเก็บเป็น UTC (`timestamptz`) แสดงผลเป็นเวลาไทย ส่วน `deadline` และ `event_date` เป็น `date`
- ค่าที่ไม่มีใช้ `null`, รายการว่างใช้ `[]`
- ทุกตารางมี `created_at`; ตาราง `users`, `user_skills`, `projects`, `project_positions`, `applications` มี `updated_at` ระบบตั้งค่าเองทั้งคู่ ไม่รับจากฟอร์ม
- ลิงก์รูป (`profile_image_url`, `image_url`) และ `event_url` ต้องขึ้นต้นด้วย `http://` หรือ `https://` รูปที่อัปโหลดผ่านเว็บเก็บบน Cloudflare R2 และบันทึกเป็น URL (รูปแบบ `images/<R2_ENV>/<uuid>.<jpg|png|webp>` ใต้ `R2_PUBLIC_URL`) ดู D-013 หน้าที่แสดงรูปของคนอื่น (Home, Explore, My Projects, หน้าโปรเจกต์และหน้า Manage) แสดงเฉพาะ URL ในรูปแบบนี้ใต้ `R2_PUBLIC_URL` (ทุก `R2_ENV`) ผ่าน `trustedImageUrl` ลิงก์อื่นที่ตั้งผ่าน API จะแสดงเป็นตัวอักษรย่อหรือไม่มีรูปปก เพื่อไม่ให้ server ภายนอกรู้ IP ของคนที่เปิดดู
- ต้อง login ก่อนเข้าถึงข้อมูลทุกอย่าง (D-010)

## 10 ตาราง

### ข้อมูลกลาง (ผู้ใช้อ่านได้อย่างเดียว เพิ่ม/แก้ผ่าน `supabase/seed.sql`)

- `departments`: `department_id`, `department_name`, `faculty_name` — คณะ/ภาควิชาทางการของ มจธ. (D-008)
  - ไม่มีตัวเลือก "อื่น ๆ" หรือ "ไม่ระบุภาควิชา" ผู้ใช้ต้องเลือกภาควิชาจริง (migration `20261119000300` ลบแถวเหล่านี้ออก) ผลคือ คณะศิลปศาสตร์และบัณฑิตวิทยาลัยการจัดการและนวัตกรรมยังไม่มีภาควิชาในรายการ จนกว่าจะเพิ่มภาควิชาจริงของคณะเหล่านี้
- `project_types`: `project_type_id`, `type_name` — `Hackathon`, `Competition`, `Personal Project` ทุกประเภทใช้กฎเดียวกัน (D-006)
- `positions`: `position_id`, `position_name`, `category` — รายการกลาง ผู้ใช้เพิ่มเองไม่ได้ (D-005) `category` ใช้จัดกลุ่มใน dropdown (เช่น Software, Data & AI, Design & Media) ค่าเริ่มต้นคือ `General`
- `skills`: `skill_id`, `skill_name`, `category` — จัดกลุ่มใน dropdown เหมือน `positions` (เช่น Programming Languages, Design & Media)
  - เพิ่ม Position/Skill ใหม่ได้ใน migration แต่ห้ามลบหรือเปลี่ยนชื่อแถวที่มีอยู่ เพราะ `user_skills`, `project_position_skills`, `project_positions` อ้างอิงด้วย id

### ผู้ใช้

- `users`: `user_id`, `email`, `profile_image_url`, `first_name`, `last_name`, `student_id`, `bio`, `contact_info`, `department_id`
  - สร้างแถวตอนผู้ใช้**กรอกโปรไฟล์เสร็จ** ไม่ใช่ตอนสมัคร login (`first_name`, `last_name`, `student_id`, `department_id` บังคับกรอก)
  - `email` ระบบดึงจากบัญชี login ให้เอง ไม่ต้องส่งจากฟอร์ม
  - insert/update ได้เฉพาะแถวของตัวเอง
- `user_skills`: `user_id`, `skill_id`, `skill_level` — `skill_level` เป็น `Beginner`, `Intermediate`, `Advanced` เขียนผ่าน `set_my_skills()` เท่านั้น (ต้องมีอย่างน้อย 1 skill, ไม่มีสิทธิ์ insert/update/delete ตรง)
  - อ่านได้: ผู้ใช้ที่ล็อกอินอ่านได้ทุกแถวโดยตั้งใจ (ทักษะเป็นข้อมูลอาชีพที่อ่อนไหวต่ำ ใช้ให้เจ้าของเห็นทักษะของผู้สมัคร) ส่วน `bio` และข้อมูลติดต่อ (ตาราง `users`) เจ้าของโปรเจกต์เห็นได้เฉพาะของผู้สมัครที่ใบสมัครเป็น `PENDING` หรือ `ACCEPTED` เว็บไม่มีหน้าโปรไฟล์ของผู้ใช้อื่น จึงไม่มีทางเห็นทักษะคนอื่นในหน้าเว็บ ยกเว้นเจ้าของที่ดูผู้สมัคร

### โปรเจกต์

- `projects`: `project_id`, `image_url`, `title`, `description`, `project_type_id`, `event_name`, `event_description`, `organizer`, `event_date`, `event_location`, `prize`, `event_url`, `created_by`, `max_members`, `deadline`, `project_status`
  - `created_by` = เจ้าของโปรเจกต์
  - `project_status`: `OPEN`, `CLOSED`, `COMPLETED`, `CANCELLED` (ไม่มีการลบโปรเจกต์ ใช้ `CANCELLED`) การไม่ลบข้อมูลนี้คือ soft-delete ของระบบ: โปรเจกต์ใช้ `CANCELLED`/`COMPLETED` และใบสมัครใช้ `REJECTED`/`CANCELLED` เพื่อเก็บประวัติ ส่วน `users` ไม่มีการลบหรือปิดบัญชีในเว็บ (ลบได้เฉพาะผู้ดูแลผ่าน Supabase Auth แล้ว cascade) และไม่มีหน้าโปรไฟล์ของผู้ใช้อื่น
  - ฟิลด์ `event_*`, `organizer`, `prize` ไม่บังคับ ใช้แสดงผลเท่านั้น
  - **สร้างผ่าน `create_project()` เท่านั้น** แก้ไขได้เฉพาะเจ้าของ
  - `project_status` เขียนผ่าน `set_project_status()` / `update_project()` เท่านั้น; `max_members` เขียนผ่าน `update_project()` เท่านั้น ไม่มีสิทธิ์ update คอลัมน์เหล่านี้ตรงผ่าน Data API
  - คอลัมน์อื่นของ `projects` (ชื่อ รายละเอียด กำหนดการ รูป ฯลฯ) เขียนผ่าน `update_project()` เท่านั้นเช่นกัน ไม่มีสิทธิ์ update ตรงผ่าน Data API เพื่อไม่ให้ข้ามการตรวจใน RPC (เช่น `deadline` ย้อนหลัง)
  - โปรเจกต์ `COMPLETED`/`CANCELLED` แก้เนื้อหาไม่ได้ทั้งหมด: `update_project()` ตอบ `PROJECT_FINAL` และ trigger `lock_finished_project_content` กันการเขียนตรงเป็นด่านสุดท้าย
- `project_positions`: `project_position_id`, `project_id`, `position_id`, `position_status`, `required_count`
  - หนึ่งตำแหน่งต่อโปรเจกต์ไม่ซ้ำ (unique `project_id + position_id`)
  - `position_status`: `OPEN`, `FILLED`, `CLOSED` — ระบบตั้ง `OPEN`/`FILLED` ให้เองตามจำนวนที่รับแล้ว ค่า `CLOSED` ยังอยู่ใน schema แต่เวอร์ชันนี้ไม่มีทางตั้งค่า (เจ้าของปิดรับทั้งโปรเจกต์ที่หน้า Manage แทน)
  - `required_count` นับรวมเจ้าของ ถ้าเจ้าของอยู่ตำแหน่งนั้น
  - เจ้าของเพิ่มตำแหน่งและแก้ `required_count` ผ่าน `create_project()` / `update_project()` เท่านั้น เพื่อให้ล็อกโปรเจกต์ก่อนแก้จำนวนรับทุกครั้ง ลบได้เฉพาะตำแหน่งที่ยังไม่มีใบสมัคร การลบตำแหน่ง แก้ `position_status` และเพิ่ม/ลบ skill แนะนำของตำแหน่งตรงผ่าน Data API ถูกยกเลิกสิทธิ์ ต้องผ่าน `update_project()` เท่านั้น
- `project_position_skills`: `project_position_id`, `skill_id` — Skill ที่อยากได้ ไม่บังคับ (D-002)

### ใบสมัคร

- `applications`: `application_id`, `user_id`, `project_id`, `project_position_id`, `message`, `application_status`, `rejection_feedback`, `applied_at`, `accepted_at`
  - `application_status`: `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`
  - `REJECTED` ต้องมี `rejection_feedback`; `accepted_at` มีค่าเฉพาะ `ACCEPTED`
  - อ่านได้: ใบของตัวเอง + ใบที่ส่งมาโปรเจกต์ของเรา
  - **เขียนผ่านฟังก์ชันเท่านั้น** ไม่มีการ insert/update ตรง

### สมาชิกทีม (นอกขอบเขต MVP)

สมาชิกของโปรเจกต์คือใบสมัครที่ `ACCEPTED` (และเจ้าของ) ยังไม่มีการออกจากทีม การนำสมาชิกออก การยกเลิกการรับหรือการปฏิเสธ และการแก้ข้อความใบสมัคร (ต้องยกเลิกแล้วสมัครใหม่ ซึ่งทำได้เมื่อสถานะเป็น `CANCELLED`) เป็นการตัดสินใจที่ตั้งใจ: `cancel_application` ใช้ได้เฉพาะ `PENDING` และ `decide_application` ใช้ได้เฉพาะ `PENDING` ทางออกของทีมคือจบ (`COMPLETED`) หรือยกเลิก (`CANCELLED`) โปรเจกต์ ถ้าจะเพิ่มต้องมี RPC และ migration ใหม่

## กฎที่ฐานข้อมูลบังคับ

- **เจ้าของคือสมาชิกคนแรก:** `create_project()` สร้างใบสมัคร `ACCEPTED` ให้เจ้าของในตำแหน่งที่เจ้าของเลือก สมาชิกทีมจึงนับจากใบ `ACCEPTED` อย่างเดียว ไม่ต้องบวกเจ้าของเพิ่ม
- **ขนาดทีม:** `max_members` ต้องไม่น้อยกว่า 2 (รวมเจ้าของ) ตรวจทั้งในฟอร์ม, server action และ trigger `require_min_team_size` (ตรวจเฉพาะตอนสร้างหรือเปลี่ยนค่า จึงไม่กระทบแถวเก่าที่เป็น 1)
- **Skill แนะนำของตำแหน่งเจ้าของ:** ตำแหน่งที่เจ้าของโครงการเลือกเพิ่ม Skill แนะนำได้เมื่อมีอย่างน้อย 2 ที่นั่ง (มีที่นั่งให้คนอื่นด้วย) ถ้ามีที่เดียวคือเจ้าของเอง server action จะตัด Skill ของตำแหน่งนั้นทิ้ง
- **จำนวนที่นั่ง:** `SUM(required_count)` ทุกตำแหน่ง = `max_members` ตรวจในฟอร์ม, server action และ constraint trigger `require_full_team_plan` ตอนจบ transaction (ไม่เท่ากัน → `VALIDATION_ERROR`; เกินระหว่างแก้ → `CAPACITY_EXCEEDED`) โปรเจกต์เก่าที่ยังไม่เท่ากันถูกบังคับเมื่อแก้จำนวนครั้งถัดไป และรับคนเกิน `required_count` ไม่ได้ แม้กด Accept พร้อมกัน
- **ใบสมัครซ้ำ (D-003 ฉบับแก้ 4 พ.ย. 2026):**
  - 1 คนมีใบ `PENDING`/`ACCEPTED` ได้ 1 ใบต่อโปรเจกต์ (สมัครโปรเจกต์อื่นได้)
  - ถูก `REJECTED` → สมัคร**ตำแหน่งเดิม**ในโปรเจกต์นั้นไม่ได้อีก แต่สมัครตำแหน่งอื่นได้
  - `CANCELLED` (ยกเลิกเอง) → สมัครตำแหน่งเดิมใหม่ได้
  - เจ้าของสมัครโปรเจกต์ตัวเองไม่ได้ (มีใบ `ACCEPTED` อยู่แล้ว)
- **Deadline (D-007):** สมัครได้ถึง 23:59 เวลาไทยของวัน `deadline` เลยแล้วสมัครไม่ได้ แต่เจ้าของยัง Accept/Reject ได้ ระบบไม่เปลี่ยน `project_status` เอง ถ้าโปรเจกต์มี `event_date` ต้องมี `deadline` ด้วย (ฟอร์มใส่ให้เท่าวันงานเป็นค่าเริ่มต้น และ trigger `require_apply_by_with_event_date` บน `projects` ปฏิเสธด้วย `VALIDATION_ERROR` ถ้าบันทึกวันงานโดยไม่มี `deadline` หรือถ้า `deadline` เลยวันงาน โดยเช็กตอนสร้างหรือเมื่อวันทั้งสองเปลี่ยน) ส่วนโปรเจกต์ที่ไม่มี `deadline` ไม่หมดเขตตามเวลา และ `event_date` ไม่ใช้ปิดรับสมัคร
- **ข้อมูลส่วนตัว (D-009):** `bio`, `contact_info`, `email`, `student_id` อ่านได้เฉพาะตัวเอง + เจ้าของโปรเจกต์ที่ผู้ใช้สมัครไป **ขณะใบสมัครยัง `PENDING` หรือ `ACCEPTED`** เมื่อใบถูก `REJECTED`/`CANCELLED` เจ้าของเห็นเฉพาะข้อมูลใน `public_profiles` คนอื่นใช้ view `public_profiles`

## Views (อ่านด้วย `supabase.from('ชื่อ view')`)

| View | ฟิลด์ | ใช้ทำอะไร |
|---|---|---|
| `public_profiles` | `user_id`, `first_name`, `last_name`, `profile_image_url`, `department_id`, `department_name`, `faculty_name` | แสดงชื่อ/รูป/ภาควิชาของคนอื่น (ไม่มีข้อมูลส่วนตัว) |
| `project_summaries` | ทุกฟิลด์ของ `projects` + `type_name`, `is_past_deadline` | การ์ดโปรเจกต์ หน้าค้นหา หน้า Detail |
| `position_availability` | `project_position_id`, `project_id`, `position_id`, `position_name`, `position_status`, `required_count`, `accepted_count`, `remaining_count` | แสดงตำแหน่งพร้อมจำนวนที่ยังขาด |
| `project_members` | `application_id`, `project_id`, `project_position_id`, `position_id`, `position_name`, `user_id`, `is_owner`, `accepted_at` | รายชื่อสมาชิกทีม (ไม่มีข้อความสมัคร) |
| `project_applicant_counts` | `project_id`, `applicant_count` | จำนวนใบสมัครที่รอพิจารณา (`PENDING`) ต่อโปรเจกต์สำหรับการ์ด Explore |

`project_applicant_counts` นับแถว `applications` ที่เป็น `PENDING` เท่านั้น ไม่รวมใบ `ACCEPTED` ของเจ้าของและสมาชิก และไม่รวม `REJECTED`/`CANCELLED` และไม่คืนแถวสำหรับโปรเจกต์ที่ไม่มีใบสมัครที่เข้าเกณฑ์ (หน้าจอแสดงเป็น 0 เมื่อโหลด view สำเร็จ) ผู้ใช้ที่ล็อกอิน (`authenticated`) อ่านยอดรวมได้ทุกโปรเจกต์ ส่วน `anon` ไม่มีสิทธิ์ View ใช้สิทธิ์เจ้าของเพื่อคำนวณยอดรวมข้าม RLS ของใบสมัคร แต่ไม่เปิดตัวตน ข้อความสมัคร หรือข้อมูลติดต่อของผู้สมัคร และไม่เปลี่ยนสิทธิ์การอ่านตาราง `applications` ตาม D-009

หน้าค้นหาซ่อนโปรเจกต์ที่เลย deadline โดยค่าเริ่มต้น: กรอง `is_past_deadline = false`

## ฟังก์ชัน (เรียกด้วย `supabase.rpc('ชื่อ', {...})`)

ทุกฟังก์ชันใช้ผู้ใช้จาก session ไม่รับ `user_id` จากหน้าเว็บ

### `create_project` → คืน `project_id`

| พารามิเตอร์ | บังคับ | หมายเหตุ |
|---|---|---|
| `p_title` | ✓ | |
| `p_project_type_id` | ✓ | |
| `p_max_members` | ✓ | รวมเจ้าของ |
| `p_owner_position_id` | ✓ | ตำแหน่งของเจ้าของเอง |
| `p_positions` | | `[{ "position_id": "...", "required_count": 2, "skill_ids": ["..."] }]` ถ้าไม่มีตำแหน่งของเจ้าของในรายการ ระบบเพิ่มให้ `required_count = 1` |
| `p_description`, `p_deadline`, `p_image_url` | | `p_deadline` ต้องไม่ใช่วันที่ผ่านมาแล้ว ต้องมีเมื่อส่ง `p_event_date` และต้องไม่เกินวันงาน |
| `p_event_name`, `p_event_description`, `p_organizer`, `p_event_date`, `p_event_location`, `p_prize`, `p_event_url` | | |

### `set_project_status(p_project_id, p_status)` → คืน `void`

เฉพาะเจ้าของ (ไม่ใช่เจ้าของ → `NOT_FOUND`) เปลี่ยน `project_status` เป็น `OPEN`, `CLOSED`, `COMPLETED` หรือ `CANCELLED` ค่าอื่น → `VALIDATION_ERROR` โปรเจกต์ที่เป็น `COMPLETED`/`CANCELLED` แล้วเปลี่ยนสถานะไม่ได้ (`PROJECT_FINAL`) การเปิดรับ (`OPEN`) ต้องไม่เลย `deadline` (`DEADLINE_PASSED`) ไม่เลย `event_date` (`EVENT_PASSED`) และยังมีตำแหน่งว่าง (`POSITIONS_FULL`) ตรงกับสวิตช์ “Accepting applications” ในหน้าแก้ไข เมื่อเปลี่ยนเป็น `COMPLETED`/`CANCELLED` ใบสมัคร `PENDING` ทั้งหมดถูก `REJECTED` ใน transaction เดียวกัน พร้อม `rejection_feedback` เป็น “This project was completed.” หรือ “This project was cancelled.” หน้า Manage Project (`/projects/[id]/manage`) เรียกใช้ฟังก์ชันนี้

### `update_project` → คืน `void`

เฉพาะเจ้าของ (ไม่ใช่เจ้าของหรือไม่พบ id → `NOT_FOUND`) แก้โปรเจกต์และตำแหน่งใน transaction เดียว ทุกคอลัมน์ถูกแทนที่ด้วยพารามิเตอร์ (ส่ง `null` เพื่อล้างฟิลด์ไม่บังคับ)

| พารามิเตอร์ | บังคับ | หมายเหตุ |
|---|---|---|
| `p_project_id`, `p_title`, `p_project_type_id`, `p_max_members` | ✓ | |
| `p_positions` | ✓ | รายการตำแหน่ง **ทั้งหมด** ที่โปรเจกต์ควรมี (รูปแบบเดียวกับ `create_project`) ตำแหน่งที่ไม่อยู่ในรายการจะถูกลบ แต่ลบได้เฉพาะตำแหน่งที่ไม่เคยมีใบสมัครเลย (`POSITION_HAS_APPLICATIONS`) ตำแหน่งของเจ้าของต้องอยู่ในรายการ (`VALIDATION_ERROR`) ลด `required_count` ต่ำกว่าคนที่รับแล้วไม่ได้ (`REQUIRED_BELOW_ACCEPTED`) ผลรวมเกิน `p_max_members` ไม่ได้ (`CAPACITY_EXCEEDED`) |
| `p_project_status` | ✓ | เปลี่ยนได้เฉพาะ `OPEN` ↔ `CLOSED` โปรเจกต์ `COMPLETED`/`CANCELLED` ต้องส่งค่าเดิม |
| `p_description`, `p_deadline`, `p_image_url`, `p_event_*`, `p_organizer`, `p_prize` | | `p_deadline` ต้องไม่เป็นวันที่ผ่านมาแล้ว **ยกเว้นเท่ากับค่าที่บันทึกไว้เดิม** (วัน Event/Apply by ที่ผ่านไปแล้วไม่บล็อกการแก้ฟิลด์อื่น) ต้องมี `p_deadline` เมื่อส่ง `p_event_date` และ `p_deadline` ต้องไม่เกิน `p_event_date` |

เมื่อเปลี่ยน `CLOSED` → `OPEN` ค่า `p_deadline` และ `p_event_date` ที่จะบันทึกต้องไม่ผ่านมาแล้ว แม้เท่ากับค่าที่บันทึกไว้เดิม (`DEADLINE_PASSED` / `EVENT_PASSED`) สามารถแก้วันเป็นวันนี้หรือวันข้างหน้า หรือล้างวัน แล้วเปิดรับใน transaction เดียวกันได้ การตรวจนี้ไม่บล็อกการแก้ฟิลด์อื่นขณะยังปิดรับอยู่

การเปิดรับอีกครั้งต้องมีตำแหน่งว่างหลังบันทึกรายการตำแหน่งทั้งหมด (`POSITIONS_FULL` ถ้ารับครบแล้ว) จึงเพิ่มจำนวนรับและเปิดรับใน transaction เดียวกันได้

### `submit_application(p_project_position_id, p_message)` → คืนแถว `applications`

### `cancel_application(p_application_id)` → คืนแถว `applications`

ยกเลิกได้เฉพาะใบของตัวเองที่ยัง `PENDING`

### `decide_application(p_application_id, p_decision, p_rejection_feedback)` → คืนแถว `applications`

`p_decision` เป็น `ACCEPTED` หรือ `REJECTED` เฉพาะเจ้าของโปรเจกต์ ถ้า `REJECTED` ต้องส่ง `p_rejection_feedback`

หลังสมัคร/ยกเลิก/ตัดสิน ให้โหลดข้อมูลตำแหน่งและใบสมัครใหม่ ไม่แก้ตัวเลขในหน้าจอเอง

## รหัส error

เมื่อฟังก์ชันหรือกฎไม่ผ่าน `error.message` จะเป็นรหัสด้านล่าง ให้หน้าเว็บแปลเป็นข้อความภาษาอังกฤษ ไม่แสดงรหัสหรือรายละเอียดฐานข้อมูลให้ผู้ใช้เห็น

| รหัส | ความหมาย | ตัวอย่างข้อความ |
|---|---|---|
| `UNAUTHENTICATED` | ยังไม่ login | Please log in. |
| `PROFILE_REQUIRED` | ยังไม่กรอกโปรไฟล์ | Complete your profile first. |
| `FORBIDDEN` | ไม่มีสิทธิ์ | You do not have permission to do this. |
| `NOT_FOUND` | ไม่พบข้อมูล (หรือไม่มีสิทธิ์เห็น) | This item could not be found. |
| `VALIDATION_ERROR` | ข้อมูลไม่ถูกต้อง | Check your information and try again. |
| `PROJECT_NOT_OPEN` | โปรเจกต์ไม่เปิดรับ | This project is no longer recruiting. |
| `POSITION_NOT_OPEN` | ตำแหน่งปิดรับ | This position is closed. |
| `POSITION_FULL` | ตำแหน่งเต็ม | This position is full. |
| `DEADLINE_PASSED` | เลย deadline | The application deadline has passed. |
| `EVENT_PASSED` | เลย `event_date` (ใช้กับการเปิดรับใน `set_project_status` / `update_project`) | The event date has passed. Pick a new one in Edit project to reopen applications. |
| `POSITIONS_FULL` | ทุกตำแหน่งรับครบแล้ว (ใช้กับการเปิดรับใน `set_project_status` / `update_project`) | All positions are filled. Add openings in Edit project to reopen applications. |
| `PROJECT_FINAL` | โปรเจกต์จบแล้ว (`COMPLETED`/`CANCELLED`) เปลี่ยนสถานะหรือแก้เนื้อหาไม่ได้ | This project has ended, so it can no longer be changed. |
| `ACTIVE_APPLICATION_EXISTS` | มีใบสมัครที่ยังดำเนินอยู่ในโปรเจกต์นี้ | You already have an active application for this project. |
| `PREVIOUSLY_REJECTED` | เคยถูกปฏิเสธตำแหน่งนี้ | Try another position in this project. |
| `APPLICATION_NOT_PENDING` | ใบสมัครไม่ได้อยู่ในสถานะรอ | This application has already been processed. |
| `POSITION_HAS_APPLICATIONS` | ตำแหน่งที่เคยมีใบสมัครลบไม่ได้ (ใช้กับ `update_project`) | A position that already has applications can't be removed. Refresh this page to see the latest positions. |
| `EMAIL_DOMAIN_NOT_ALLOWED` | อีเมลไม่ใช่โดเมน KMUTT ที่อนุญาต (Auth hook ตอนสมัคร) | Use your KMUTT student email address. |
| `CAPACITY_EXCEEDED` | จำนวนรับรวมเกิน `max_members` | Position capacity exceeds the project member limit. |
| `REQUIRED_BELOW_ACCEPTED` | ลดจำนวนรับต่ำกว่าคนที่รับแล้ว | Capacity cannot be lower than the number of accepted members. |

การแก้ตารางตรง (เช่น `update projects`) ที่ไม่มีสิทธิ์ จะไม่ขึ้น error แต่**ไม่มีแถวไหนถูกแก้** ให้ตรวจผลลัพธ์ด้วย `.select()` หลัง update

## ข้อมูลจำลอง (`mock-data.json`)

ใช้ทำหน้าจอระหว่างที่ส่วนอื่นยังไม่พร้อม ชื่อฟิลด์ตรงกับ views/ตารางด้านบน เป็นข้อมูลสมมติทั้งหมด ไม่ใช่ seed

- `reference_time` คือ "เวลาปัจจุบัน" ของชุดข้อมูล ใช้ประเมิน deadline
- ผู้ใช้สาธิต 1 เป็นเจ้าของ อยู่ตำแหน่ง Backend Developer; ผู้ใช้สาธิต 2 ได้รับ Frontend Developer; ผู้ใช้สาธิต 3 รอพิจารณา UI/UX Designer
- โปรเจกต์รับได้ 4 คน: Backend 1 (เจ้าของ) + Frontend 1 + UI/UX 2
- mock ID ใช้เฉพาะในไฟล์นี้ ฐานข้อมูลจริงจะได้ ID ใหม่

## การเปลี่ยนข้อตกลง

- เปลี่ยน schema ด้วย migration ใหม่เท่านั้น ห้ามแก้ migration ที่ merge แล้ว
- เปลี่ยนชื่อฟิลด์/ค่า/ฟังก์ชันเมื่อไหร่ ให้อัปเดตไฟล์นี้ `mock-data.json` และ database types ใน PR เดียวกัน
- คงไว้ที่ 10 ตาราง ข้อมูลที่คำนวณได้ใช้ view แทนการเพิ่มตาราง
