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

## Repository settings checklist

- เชิญสมาชิกทีมด้วยสิทธิ์ Write เท่าที่จำเป็น
- ป้องกัน `main` ด้วย ruleset: บังคับ Pull Request, อย่างน้อย 1 approval และ CI `quality` ต้องผ่าน
- ห้าม force push และห้ามลบ `main`
- ใช้ CODEOWNERS เป็นค่าเริ่มต้น และอัปเดตเมื่อแบ่ง ownership หลังเชิญสมาชิกครบ
- เปิด Dependabot security updates แต่ major version upgrades ต้องเป็นงานที่ทีมตั้งใจทำและทดสอบแยก

## Suggested ownership

แบ่งตาม feature slice มากกว่าแยก frontend/backend ถาวร เพื่อให้แต่ละคนเข้าใจ flow ทั้งเส้น ตัวอย่าง slice แรก: auth/onboarding, project discovery, project management, applications/applicant board
