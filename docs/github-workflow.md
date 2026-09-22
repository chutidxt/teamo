# GitHub workflow

## Board

ใช้ GitHub Issues เป็นหน่วยงานหนึ่งชิ้น แต่ละ issue ควรมี user story, acceptance criteria, งานฐานข้อมูลที่กระทบ และภาพ/reference สำหรับงาน UI

## Branch and PR

- `main` ต้องพร้อม demo เสมอและห้าม push ตรง
- branch: `feat/...`, `fix/...`, `docs/...`, `chore/...`
- PR ทำเรื่องเดียว เชื่อม issue และต้องผ่าน CI
- งาน UI แนบภาพ desktop/mobile
- งาน schema อธิบาย migration, RLS และวิธี rollback
- อย่างน้อย 1 approval ก่อน squash merge

## Suggested ownership

แบ่งตาม feature slice มากกว่าแยก frontend/backend ถาวร เพื่อให้แต่ละคนเข้าใจ flow ทั้งเส้น ตัวอย่าง slice แรก: auth/onboarding, project discovery, project management, applications/applicant board
