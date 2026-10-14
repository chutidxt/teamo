# ข้อตกลงข้อมูลร่วมกัน

ใช้เอกสารนี้ร่วมกับ [แผนแบ่งงาน](../CONTRIBUTING.md) เพื่อพัฒนาแต่ละส่วนได้โดยไม่ต้องรอฟีเจอร์ของเพื่อนเสร็จ ปัจจุบันเป็นข้อตกลงทางเทคนิคสำหรับเตรียมงาน ยังไม่มีโค้ด API หรือ schema ที่ deploy แล้ว

## วิธีเริ่มงานคู่ขนาน

1. ทุกคนอ่านชื่อข้อมูลและรูปแบบการส่งต่อในไฟล์นี้ก่อนออกแบบหน้าจอ
2. ใช้ [ข้อมูลจำลองกลาง](mock-data.json) ชุดเดียวกัน จึงอ้างผู้ใช้ โปรเจกต์ ตำแหน่ง และใบสมัครด้วย ID เดียวกัน
3. เมื่อเริ่มเขียนโค้ด ให้แต่ละคนแยกการอ่าน/เขียนข้อมูลออกจากหน้าจอ ใช้ข้อมูลจำลองผ่านจุดเรียกเดียวกับที่จะเชื่อมข้อมูลจริงภายหลัง
4. เปลี่ยนจากข้อมูลจำลองเป็นข้อมูลจริงทีละจุด เมื่ออีกส่วนพร้อม โดยคงชื่อฟิลด์และรูปแบบผลลัพธ์ไว้
5. การเชื่อมครบทั้ง flow และการทดสอบสิทธิ์จริงเป็นงานร่วมกัน ข้อมูลจำลองใช้ตรวจหน้าจอและการส่งต่อข้อมูลเท่านั้น

การใช้ mock user ไม่ใช่การ Login จริง และไม่ให้สิทธิ์เขียนฐานข้อมูล การทำ mutation จริงต้องใช้ตัวตนจาก Supabase Auth และตรวจสิทธิ์ในฐานข้อมูลเสมอ

## ชื่อและชนิดข้อมูล

- ชื่อตารางและฟิลด์ใช้ `snake_case` ตาม requirement เช่น `project_position_id`; ชื่อฟังก์ชันที่เสนอใช้ `camelCase` เช่น `getProjectDetail`
- ID เป็น UUID string ห้ามใช้ชื่อโปรเจกต์หรือชื่อคนแทน ID
- `user_id` ของผู้ใช้จริงตรงกับ ID จาก Supabase Auth; mock IDs ใช้เฉพาะข้อมูลจำลอง
- จำนวนรับและจำนวนสมาชิกเป็น integer; วันที่/เวลาเป็น ISO 8601 ที่มี timezone เก็บและส่งเป็น UTC แล้วแสดงเวลาไทยในหน้าจอ
- ค่าไม่มียังใช้ `null`; รายการที่ไม่มีข้อมูลใช้ `[]`; จำนวนที่เป็นศูนย์ใช้ `0`
- ช่อง optional ของตัวกรองที่ไม่ได้เลือกให้ละไว้ ส่วน `bio`, `contact_info`, `accepted_at` ที่ไม่มีค่าให้ส่ง `null`
- ชื่อแสดงภาษาไทยแยกจากค่าที่เก็บ เช่น แสดง “รอพิจารณา” แต่ใช้ค่า `PENDING`

## ฟิลด์ของ 10 ตาราง

ชื่อด้านล่างมาจาก requirement ต้นทาง กำหนดไว้ให้ทุกคนใช้ตรงกัน ส่วน constraints รายละเอียดจะตกลงและสร้างผ่าน migration เมื่อเริ่มงานฐานข้อมูล

### คนที่ 1 ดูแล

- `departments`: `department_id`, `department_name`, `faculty_name`
- `users`: `user_id`, `email`, `student_id`, `first_name`, `last_name`, `bio`, `contact_info`, `department_id`
- `skills`: `skill_id`, `skill_name`
- `user_skills`: `user_id`, `skill_id`, `skill_level`

### คนที่ 2 ดูแล

- `project_types`: `project_type_id`, `type_name`
- `projects`: `project_id`, `owner_id`, `project_type_id`, `title`, `description`, `max_members`, `deadline`, `project_status`
- `positions`: `position_id`, `position_name`
- `project_positions`: `project_position_id`, `project_id`, `position_id`, `required_count`, `position_status`
- `project_position_skills`: `project_position_id`, `skill_id`

### คนที่ 3 ดูแล

- `applications`: `application_id`, `user_id`, `project_position_id`, `message`, `application_status`, `applied_at`, `accepted_at`

ฟิลด์เสริมที่วางแผนใช้ร่วมกัน: `created_at` สำหรับทุกตาราง และ `updated_at` สำหรับ `users`, `projects`, `project_positions`, `applications`, `user_skills` ให้ระบบสร้าง/อัปเดตเอง ไม่รับค่าจากฟอร์ม

## ค่าสถานะร่วมกัน

ใช้ชุดชื่อที่มีอยู่ใน requirement และแผนเดิมเป็นคำศัพท์กลาง การเปลี่ยนสถานะอัตโนมัติยังต้องรอข้อสรุปที่เกี่ยวข้อง

- `project_status`: `DRAFT`, `OPEN`, `FULL`, `CLOSED`, `COMPLETED`, `CANCELLED`
- `position_status`: `OPEN`, `FULL`, `CLOSED`
- `application_status`: `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`
- `skill_level`: `BEGINNER`, `INTERMEDIATE`, `ADVANCED` เป็นชุดชื่อทางเทคนิคที่เสนอให้ใช้ร่วมกัน
- `type_name`: `GENERAL`, `COMPETITION` เป็นตัวอย่างประเภทตาม requirement; ไม่สรุปว่ามีกฎการสมัครต่างกัน

ข้อสรุป D-002 เมื่อ 14 ตุลาคม 2026: Skill ไม่ครบก็สมัครได้ ใช้ Skill เป็นข้อมูลประกอบ/preferred ไม่ตรวจว่าครบทุก Skill เพื่อบล็อกใบสมัคร ส่วนเงื่อนไขอื่นยังตรวจตามกฎที่ยืนยันแล้ว

ข้อสรุป D-003/D-004 เมื่อ 15 ตุลาคม 2026: ผู้ใช้มีใบสมัคร `PENDING` หรือ `ACCEPTED` ได้หนึ่งตำแหน่งต่อโปรเจกต์ แต่สมัครโปรเจกต์อื่นได้ หลัง `CANCELLED`/`REJECTED` สมัครใหม่ตำแหน่งเดิมหรือเปลี่ยนตำแหน่งได้โดยสร้างใบสมัครใหม่และเก็บประวัติเดิม การส่งพร้อมกันหลายตำแหน่งในโปรเจกต์เดียวกันต้องตรวจใน transaction ไม่ใช้ unique ตลอดชีพที่ห้ามสมัครใหม่ และไม่ตรวจซ้ำเฉพาะตำแหน่งโดยปล่อยให้สมัครตำแหน่งอื่นในโปรเจกต์เดียวกัน

ข้อสรุป D-009: เฉพาะเจ้าของโปรเจกต์ที่ได้รับใบสมัครอ่านข้อมูลส่วนตัวของผู้สมัคร (`bio`/`contact_info`) ใน Board/Detail ได้หลังส่งใบสมัคร ผู้ใช้อ่าน/แก้ข้อมูลตนเองได้ตาม flow โปรไฟล์เดิม สำหรับ query ข้ามส่วนหรือหน้าทีม ให้คืน `null` เมื่อผู้เรียกไม่มีสิทธิ์ ห้ามใช้ ProfileSummary ที่มีข้อมูลส่วนตัวร่วมกันแบบไม่ตรวจสิทธิ์

## ข้อมูลที่ใช้แสดงข้ามส่วน

ข้อมูลชุดนี้เป็นผลจาก query ไม่ใช่ตารางเพิ่ม ฟิลด์ที่อ่านไม่ได้ตามสิทธิ์ต้องไม่นำออกจากฐานข้อมูล; ฝั่งแสดงผลรองรับค่า `null` ไว้ก่อน

- **ProfileSummary**: `user_id`, `first_name`, `last_name`, `department_name`, `faculty_name`, `bio`, `contact_info`, `skills` โดยแต่ละ Skill มี `skill_id`, `skill_name`, `skill_level`
- **ProjectSummary**: ฟิลด์จาก `projects` พร้อม `type_name` และ `owner` แบบ ProfileSummary
- **PositionSummary**: ฟิลด์จาก `project_positions` พร้อม `position_name`, `skills` ที่มี `skill_id`/`skill_name`, `accepted_count`, `remaining_count`
- **ProjectDetail**: ProjectSummary พร้อม `positions` ซึ่งเป็นรายการ PositionSummary
- **ApplicationSummary**: ฟิลด์จาก `applications` พร้อม `project_id`, `project_title`, `position_id`, `position_name`
- **ApplicantEntry**: ApplicationSummary พร้อม `applicant` แบบ ProfileSummary; ข้อมูลผู้สมัครอ่านได้ตามสิทธิ์ที่ทีมกำหนด
- **AcceptedTeamEntry**: `application_id`, `user_id`, `project_position_id`, `position_name`, `profile` แบบ ProfileSummary; คำนวณจากใบสมัคร `ACCEPTED` โดยไม่ส่งข้อความสมัครให้หน้ารายชื่อทีม
- **TeamSummary**: `owner` แบบ ProfileSummary และ `accepted_applications` ซึ่งเป็นรายการ AcceptedTeamEntry; ไม่เพิ่มตารางสมาชิก
- **MyProjectEntry**: ProjectSummary พร้อม `is_owner` และ `is_accepted_member` ซึ่งคำนวณจากผู้ใช้ปัจจุบัน

`accepted_count` คือจำนวนใบสมัคร `ACCEPTED` ของตำแหน่งนั้น และ `remaining_count = required_count - accepted_count` หากค่าติดลบถือว่าข้อมูลผิด ไม่ควรซ่อนด้วยการแสดงเป็นศูนย์

เจ้าของนับเป็นสมาชิก 1 คนตาม requirement แต่ไม่ได้มีใบสมัครในโปรเจกต์ของตนเอง ผู้ใช้ที่ accepted มีได้หนึ่งตำแหน่งต่อโปรเจกต์ตาม D-003/D-004 จึงนับผู้ใช้หนึ่งคนต่อใบสมัคร accepted ไม่รวมใบสมัคร `REJECTED`/`CANCELLED` ในรายชื่อสมาชิก

## จุดส่งต่อที่แต่ละคนต้องทำ

ชื่อเหล่านี้เป็นชื่อจุดเรียกข้อมูลที่เสนอ ไม่ได้กำหนดว่าต้องสร้าง REST API หรือไฟล์แยกทุกฟังก์ชัน

### คนที่ 1 ส่งให้คนที่ 2–3

- `getCurrentUser()`: คืน `user_id` เป็น UUID string ของผู้ใช้ปัจจุบันหรือ `null` ถ้าไม่ได้ Login; ต้องรองรับผู้ใช้ที่ยังสร้างโปรไฟล์ไม่เสร็จ
- `getProfile(user_id)`: คืน ProfileSummary ตามสิทธิ์อ่านที่ทีมตกลง
- `getSkills()`: คืนรายการ `skill_id` และ `skill_name` กลางสำหรับฟอร์มโปรไฟล์/ตำแหน่ง

คนที่ 1 ทำหน้าค้นหาโดยเรียก `listProjects` ที่คนที่ 2 ดูแล ไม่สร้างกฎการค้นหาซ้ำในฐานข้อมูลของตนเอง

### คนที่ 2 ส่งให้คนที่ 1 และ 3

- `listProjects(filters)`: คืนรายการ ProjectSummary; filters รับ `query`, `project_type_id`, `project_status`, `position_id`, `skill_id`, `deadline_from`, `deadline_to` เป็น optional
- `getProjectDetail(project_id)`: คืน ProjectDetail พร้อมจำนวน accepted/ที่ยังขาดของแต่ละตำแหน่ง
- `getProjectPosition(project_position_id)`: คืน object ที่มี `position` แบบ PositionSummary และ `project` แบบ ProjectSummary สำหรับหน้าสมัคร

คนที่ 2 รวมจำนวน accepted จาก `applications` ตามความหมายข้างต้น การอ่านจำนวนนี้ไม่ต้องส่งใบสมัครหรือข้อมูลส่วนตัวทั้งหมดให้หน้าค้นหา และไม่ต้องรอ Applicant Board เสร็จ

### คนที่ 3 ส่งให้หน้ารายละเอียดและหน้าส่วนตัว

- `submitApplication(project_position_id, message)`: สร้างใบสมัครใหม่ `PENDING` แล้วคืน ApplicationSummary; ตัวผู้สมัครมาจาก session ไม่รับ `user_id` ที่ฟอร์มเลือกเอง ตรวจว่าไม่มี `PENDING`/`ACCEPTED` ของผู้ใช้นี้ในโปรเจกต์เดียวกัน โดยไม่บล็อกใบสมัครใหม่จากประวัติ `REJECTED`/`CANCELLED` หรือ Skill ไม่ครบ
- `cancelApplication(application_id)`: ยกเลิกใบสมัครของตนเองที่ยัง `PENDING` แล้วคืน ApplicationSummary ล่าสุด
- `decideApplication(application_id, decision)`: decision รับเฉพาะ `ACCEPTED`/`REJECTED`; ตรวจ Owner และจำนวนรับใน transaction แล้วคืน ApplicationSummary ล่าสุด
- `getMyApplications()`: คืน ApplicationSummary ของผู้ใช้ปัจจุบัน
- `getApplicantBoard(project_id)`: คืนรายการ ApplicantEntry ให้เจ้าของโปรเจกต์
- `getMyProjects()`: คืน MyProjectEntry ที่ผู้ใช้ปัจจุบันเป็นเจ้าของหรือมีใบสมัคร `ACCEPTED`
- `getTeamMembers(project_id)`: คืน TeamSummary ตามสิทธิ์ที่ทีมตกลง

หลังสมัคร/ยกเลิก/ตัดสิน ให้โหลดใบสมัครและข้อมูลตำแหน่งใหม่ เพื่อให้จำนวนรับกับสถานะหน้าจอตรงกัน ไม่แก้ตัวเลขในหน้าจอแล้วถือว่าเป็นข้อมูลจริง

## ข้อผิดพลาดที่หน้าจอต้องรองรับ

เมื่อสำเร็จคืนผลตามชนิดที่กำหนดไว้ด้านบน การอ่านรายการที่ไม่มีข้อมูลคืน `[]`; การอ่านรายการเดี่ยวด้วย ID ที่ไม่พบใช้ `NOT_FOUND` ข้อยกเว้นคือ `getCurrentUser()` คืน `null` ตามที่ระบุไว้ เมื่อเกิดข้อผิดพลาดใช้รูปแบบ `error` ที่มี `code` และ `message` แทนผลสำเร็จ ทีมเลือกวิธีส่ง error ผ่าน Server Action หรือจุดเรียกข้อมูลตอนเริ่ม implementation

ใช้ `code` กับข้อความสำหรับผู้ใช้แยกกัน และไม่ส่งรายละเอียดภายในฐานข้อมูลออกหน้าจอ ชื่อที่เสนอ: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `PROJECT_NOT_OPEN`, `POSITION_NOT_OPEN`, `DEADLINE_PASSED`, `POSITION_FULL`, `APPLICATION_NOT_PENDING`

ทุกหน้ารองรับ loading, empty, error และ success วิธี Login ยังต้องตกลงก่อนเพิ่มข้อผิดพลาดเฉพาะวิธี Login กฎสมัครซ้ำใช้ D-003/D-004 ที่ยืนยันแล้ว โดยรูปแบบ error เฉพาะการมีใบสมัครที่ยังดำเนินอยู่ในโปรเจกต์เดียวกันให้ทีมตกลงตอน implementation ไม่เพิ่ม error ที่บล็อกใบสมัครเพราะมี Skill ไม่ครบตาม D-002

## ข้อมูลจำลองกลาง

ไฟล์ `mock-data.json` มี `reference_time` สำหรับประเมิน deadline และ `tables` ที่มี 10 ตารางเดิม เป็นข้อมูลสมมติทั้งหมด ไม่ใช่ seed สำหรับฐานข้อมูลจริง

- เวลาอ้างอิงคือ `2026-10-14T05:00:00Z` ไม่ใช้วันเวลาปัจจุบันของเครื่องในการตรวจตัวอย่างนี้
- ผู้ใช้สาธิต 1 เป็น Owner; ผู้ใช้สาธิต 2 ได้ Accept ตำแหน่ง Frontend; ผู้ใช้สาธิต 3 รอพิจารณาตำแหน่ง Backend
- โปรเจกต์รับได้รวม 3 คน: Owner 1 + Frontend 1 + Backend 1
- Frontend มี `accepted_count = 1`, `remaining_count = 0`, สถานะ `FULL`
- Backend มี `accepted_count = 0`, `remaining_count = 1`, สถานะ `OPEN`
- ทั้ง 3 คนใช้ `user_id`, `project_id`, `project_position_id`, `application_id` จากไฟล์นี้เพื่ออ้างข้อมูลเดียวกัน
- อีเมลโดเมน `.invalid`, รหัสนักศึกษา และภาควิชาในไฟล์เป็นข้อมูลสาธิต ไม่ผ่านการยืนยันมหาวิทยาลัย และไม่ใช่รายการทางการของ KMUTT; `bio`/`contact_info` เป็น `null` เพื่อไม่สมมุติสิทธิ์เปิดเผยข้อมูล
- เพื่อจำลองไม่มีข้อมูล ใช้รายการว่าง; เพื่อจำลองหมดเวลา ตั้ง deadline ก่อน reference_time; เพื่อจำลอง Reject เปลี่ยนใบสมัครที่ pending เป็น `REJECTED` และคง `accepted_at = null`
- เพื่อจำลอง Accept ตำแหน่ง Backend เปลี่ยนใบสมัครที่ pending เป็น `ACCEPTED`, ใส่ `accepted_at`, เปลี่ยนตำแหน่ง Backend เป็น `FULL` และคำนวณจำนวนใหม่ การเปลี่ยนสถานะโปรเจกต์อัตโนมัติไม่อยู่ในตัวอย่างนี้

เมื่อจำลองสถานะต่าง ๆ ให้ใช้สำเนาชุดข้อมูลในงานของตัวเอง ไม่แก้ baseline กลางให้คนอื่นได้รับผลกระทบ

## เรื่องที่ยังห้ามสมมุติเป็นข้อสรุป

อ้าง [Open decisions](open-decisions.md): D-002/D-003/D-004/D-009 ยืนยันแล้วตามกฎด้านบน ส่วน D-001 วิธี Login, D-005 Position กลาง, D-006 Competition, D-007 ปิดหลัง deadline, D-008 ภาควิชา และ D-010 การอ่านแบบ public ยังต้องสรุปก่อน implement กฎที่ขึ้นกับคำตอบ

สถานการณ์ที่ต้องทดสอบเมื่อเริ่ม implementation: Skill ไม่ครบสมัครได้; สมัครโปรเจกต์อื่นได้; มี pending/accepted ในโปรเจกต์เดิมแล้วสมัครตำแหน่งอื่นไม่ได้; canceled/rejected แล้วสร้างใบสมัครใหม่ได้และประวัติยังอยู่; ส่งใบสมัครสองตำแหน่งในโปรเจกต์เดียวกันพร้อมกันสำเร็จได้หนึ่งรายการ; เจ้าของที่ได้รับใบสมัครอ่านข้อมูลผู้สมัครได้และผู้ไม่มีสิทธิ์อ่านไม่ได้; สมาชิกยังมาจาก accepted เท่านั้น

ระหว่างรอ ใช้ mock ทำหน้าจอส่วนที่ไม่ขึ้นกับคำตอบได้ แต่ยังไม่ implement กฎหรือ RLS ที่เลือกคำตอบแทนทีม การมีฟิลด์ในผลลัพธ์ไม่ได้ให้สิทธิ์อ่านฟิลด์นั้น

## การเปลี่ยนข้อตกลง

- ก่อนเปลี่ยนชื่อ/ชนิดฟิลด์ ผลลัพธ์ หรือค่า enum ให้เจ้าของส่วนและผู้เรียกใช้ตรวจร่วมกัน แล้วอัปเดตไฟล์นี้กับข้อมูลจำลองใน PR เดียว
- การเพิ่มฟิลด์จาก query ต้องระบุว่าเป็นข้อมูลคำนวณหรือมาจากตารางใด; ไม่เพิ่มตารางเกิน 10 ตารางเพื่อความสะดวก
- หลังมี schema จริง migration เป็น source of truth ของฐานข้อมูล ต้องอัปเดตเอกสารและ generated types ให้ตรงกัน
