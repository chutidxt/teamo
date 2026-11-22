# หน้า Home

หน้า Home (`src/app/(main)/page.tsx`) ใช้ข้อมูลที่มีอยู่แล้วทั้งหมด **ไม่เพิ่มตาราง คอลัมน์ หรือ migration** จึงไม่ขัดกับ data boundary 10 ตารางใน [product scope](product-scope.md) ไม่มีระบบแจ้งเตือน การเชิญ หรือการบันทึกว่าผู้ใช้ดูรายการแล้ว (ถ้าต้องการต้องเปิด decision ใหม่ เพราะต้องแก้ฐานข้อมูล)

ลำดับบนหน้า

1. **หัวหน้า:** ทักทายด้วยชื่อ + ปุ่ม Create project พร้อมไอคอนบวก (ปุ่มส้มปุ่มเดียวของหน้า แบบเดียวกับหน้า My Projects และ Explore)
2. **ค้นหา:** ฟอร์ม GET ไป `/explore?q=…` และลิงก์ประเภทไป `/explore?type=<project_type_id>` ไม่กรองบนหน้า Home เอง ปุ่ม Search (`Button` variant `secondary`) แสดงตั้งแต่ `sm` ขึ้นไป บนมือถือซ่อน ใช้ปุ่มค้นหาบนคีย์บอร์ดแทน (`enterKeyHint="search"`) placeholder ใช้ “Find a project to join” เหมือนหน้า Explore บนมือถือ “Browse by type” อยู่บรรทัดหนึ่ง ปุ่มประเภทอยู่บรรทัดถัดไป
3. **ผู้สมัครรอตัดสิน:** แสดงเมื่อมีใบ `PENDING` ในโปรเจกต์ที่ผู้ใช้เป็นเจ้าของ รวมจำนวนตามโปรเจกต์ ถ้ามีโปรเจกต์เดียวลิงก์ไป `/projects/<id>/manage` ไม่งั้นไป `/my-projects` หายเองเมื่อตัดสินครบ
4. **Picked for your skills:** โปรเจกต์แนะนำ 3 อัน (กฎด้านล่าง)
5. **Your applications:** ใบสมัครล่าสุด 3 ใบไปยังโปรเจกต์ของคนอื่น เรียงตาม `applied_at` ไม่รวมใบ `ACCEPTED` อัตโนมัติของเจ้าของ (D-011) และไม่รวม `CANCELLED` (ยังดูได้ที่ `/applications`) ใบ `REJECTED` แสดง `rejection_feedback`

## กฎโปรเจกต์แนะนำ

โค้ดอยู่ที่ `src/lib/recommend.ts` ทดสอบด้วย `npm run test:home`

1. **ตัดออก:** โปรเจกต์ที่ผู้ใช้เป็นเจ้าของ หรือมีใบ `ACCEPTED` / `PENDING` / `REJECTED` (ใบ `CANCELLED` ไม่ตัด), `project_status` ไม่ใช่ `OPEN` หรือเลย deadline แล้ว (D-007), และไม่มีตำแหน่งที่ `isOpenPosition`
2. **คะแนน:** จำนวน Skill ของผู้ใช้ (ไม่นับซ้ำ) ที่อยู่ใน `project_position_skills` ของตำแหน่งที่ยังว่าง Skill เป็นข้อมูลประกอบเท่านั้น ไม่กันการสมัคร (D-002)
3. **ลำดับ:** คะแนนมากก่อน → `deadline` ใกล้กว่าก่อน (ไม่มี deadline ไว้ท้าย) → `project_id`
4. **เลือก:** ประเภทละ 1 อันที่อันดับดีที่สุดและคะแนน ≥ 1 (ถ้ามีมากกว่า 3 ประเภท ใช้ 3 ประเภทที่อันดับดีที่สุด) แล้วเติมตามลำดับข้อ 3 จนครบ 3 อัน ผลลัพธ์เรียงตามข้อ 3
5. ถ้าไม่มีอันไหนคะแนน ≥ 1 หัวข้อเปลี่ยนเป็น “Closing soon” และบอกผู้ใช้ว่ากำลังเห็นโปรเจกต์ที่ปิดเร็วที่สุด
6. การ์ดแสดงตำแหน่งที่ยังว่าง (ไม่ปน Skill) และ “Matches N of your skills” “Closes in X days” นับตามวันที่เวลาไทยจนถึง 14 วัน หลังจากนั้นแสดงเป็นวันที่ เช่น “Closes 8 Jan” (ใส่ปีเฉพาะเมื่อไม่ใช่ปีนี้) เน้นสีส้มเมื่อเหลือ ≤ 3 วัน

นี่เป็นกฎตายตัว ไม่ใช่ AI recommendation ที่ product scope ยกเว้นไว้

## Merge verification — 17 November 2026

Integrated with the consolidated Auth/login work, keeping both sets of npm scripts and reusing the existing shared Check/Plus icons. `npm run check`, production build and `npm run test:home` passed; CI now runs the Home checks. The existing application-flow integration script also checks Home recommendations, pending-project exclusions, owner pending counts, recent accepted/rejected states, feedback and private-data isolation. These checks passed against an isolated local Supabase stack, preserving the existing local services and data. Orca browser login → Home and search → Explore navigation passed, and the rendered Home screenshot was inspected.

### Test case (ผู้ใช้มี React, Node.js, Figma)

| โปรเจกต์ | ประเภท | ปิดใน | ตำแหน่งว่าง (Skill) | คะแนน |
|---|---|---|---|---|
| Campus Connect | Hackathon | 3 วัน | Frontend Dev (React, Figma), Backend Dev (Node.js, PostgreSQL) — UX/UI เต็มแล้ว | 3 |
| Future Learning Lab | Hackathon | 2 วัน | ML Engineer (Python, PyTorch), UX/UI Designer (Figma) | 1 |
| Data for Good | Competition | 6 วัน | Frontend Dev (React), Data Analyst (Python, SQL) | 1 |
| GreenTech Pitch | Competition | 4 วัน | Full-stack Dev (React, Node.js), UX/UI Designer (Figma) | 3 |
| Study Buddy App | Personal Project | 10 วัน | Mobile Dev (Flutter, Firebase), UX/UI Designer (Figma) | 1 |
| Club Finder Bot | Personal Project | 5 วัน | Backend Dev (Node.js, LINE API) | 1 |

ผลที่ต้องได้: Campus Connect → GreenTech Pitch → Club Finder Bot
