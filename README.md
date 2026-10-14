# Teamo

เว็บหาเพื่อนร่วมโปรเจกต์สำหรับนักศึกษา KMUTT พัฒนาโดยทีม 3 คน

## สถานะปัจจุบัน

โฟลเดอร์นี้เก็บเอกสารแบ่งงานและโครง Supabase local ผ่าน Docker ที่เจ้าของมอบหมายให้ตั้งแล้ว ยังไม่มีโค้ดแอป ตารางผลิตภัณฑ์ หรือเครื่องมือ build ของ frontend

เริ่มเขียนโค้ดเมื่อทีมตกลงเจ้าของงานและงานแรกแล้ว โดยเพิ่มเฉพาะไฟล์ที่งานนั้นต้องใช้

## เปิดสภาพแวดล้อม local

ติดตั้ง Node.js 24 และเปิด Docker Desktop แล้วรันจากโฟลเดอร์ repo:

```sh
npm ci
npm run db:start
```

เปิด Supabase Studio ที่ http://127.0.0.1:55323 ใช้ `npm run db:stop` เมื่อเลิกทำงาน อ่าน [คู่มือ Docker/Supabase ของทีม](docs/local-development.md) ก่อน reset ข้อมูลหรือเริ่มงานฐานข้อมูลจริง

## อ่านก่อนแบ่งงาน

1. [ขอบเขต MVP](docs/product-scope.md)
2. [Requirement ต้นทาง](docs/reference/TEAMO_PROJECT_CONTEXT.md)
3. [เรื่องที่ยังต้องตัดสินใจ](docs/open-decisions.md)
4. [แนวทางสถาปัตยกรรม](docs/architecture.md)
5. [แนวทาง UI](docs/design-system.md)
6. [การแบ่งงานและร่วมพัฒนา](CONTRIBUTING.md)
7. [ข้อตกลงชื่อข้อมูลและจุดส่งต่อ](docs/data-contract.md) พร้อม [ข้อมูลจำลองกลาง](docs/mock-data.json)
8. [การตั้งค่า GitHub](docs/github-workflow.md)
9. [เริ่มงาน Max / BigC / Opal และ Issues ของทีม](docs/team-start.md)
10. [Docker และ Supabase local](docs/local-development.md)

## สิ่งที่เก็บไว้

- `docs/`: ขอบเขต requirement แนวทางพัฒนา และประเด็นรอข้อสรุป
- `CONTRIBUTING.md`: ตัวอย่างแบ่งงานสำหรับ 3 คน และวิธีส่งงานให้เพื่อนตรวจ
- `AGENTS.md`: กติกาสำหรับ AI ที่ช่วยทีม
- `.github/`: template ของ Issue และ Pull Request พร้อม CODEOWNERS ชั่วคราว
- `.cursor/rules/`, `CLAUDE.md`, `.github/copilot-instructions.md`: ทางเข้ากติกาเดียวกันสำหรับเครื่องมือ AI
- `.gitignore`, `.gitattributes`, `.editorconfig`: การตั้งค่าไฟล์พื้นฐาน
- `package.json`, `package-lock.json`, `.nvmrc`: เวอร์ชันและคำสั่ง Supabase CLI กลาง ยังไม่มี dependencies ของ frontend
- `supabase/`: config local และจุดเริ่ม migrations ที่ยังไม่มี SQL ของผลิตภัณฑ์
- `.env.example`: ตัวอย่างสำหรับ frontend ในอนาคต ไม่มี key จริง

## หลักของผลิตภัณฑ์

ผู้ใช้สมัคร **ตำแหน่งในโปรเจกต์** ผ่าน Application เจ้าของโปรเจกต์เป็นผู้ Accept/Reject และสมาชิกทีมมาจากใบสมัครสถานะ `ACCEPTED` ขอบเขต MVP คงไว้ที่ 10 ตารางตามเอกสาร
