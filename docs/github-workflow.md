# GitHub workflow

## Board

ใช้ GitHub Issues เป็นหน่วยงานหนึ่งชิ้น แต่ละ issue ควรมี user story, acceptance criteria, งานฐานข้อมูลที่กระทบ และภาพ/reference สำหรับงาน UI

## Branch and PR

- `main` เก็บฉบับที่ทีมตรวจแล้วตาม phase ปัจจุบัน; ตอนนี้เป็นเอกสาร และงานปกติห้าม push ตรง
- branch ตามงาน: `feat/...`, `fix/...`, `docs/...`, `chore/...`; branch ส่วนตัวที่สร้างไว้ใช้ `codex/...`
- PR ทำเรื่องเดียว เชื่อม issue และต้องผ่าน CI เมื่อทีมตั้งค่าระบบตรวจโค้ดแล้ว
- งาน UI แนบภาพ desktop/mobile
- งาน schema อธิบาย migration, RLS และวิธี rollback
- อย่างน้อย 1 approval ก่อน merge; เลือกวิธี merge ตามอายุของ branch ตามหัวข้อด้านล่าง

## Branch สำหรับทีม

- Max (`chutidxt`): `codex/max`
- BigC (`Tobiyoshi`): `codex/bigc`
- Opal (`orporpanggg`): `codex/opal`

ทั้งสาม branch เริ่มจาก `main` ฉบับเอกสารเดียวกัน งานเตรียมส่วนที่ 1–3 อยู่ใน [คู่มือเริ่มงานทีม](team-start.md) เจ้าของจะระบุเองว่าใครรับส่วนไหน จึงยังไม่ตั้ง assignee ของงานฟีเจอร์ ชื่อ branch ไม่ได้ให้สิทธิ์เข้าถึง repository; BigC ยังต้องรับคำเชิญก่อนใช้งาน

สำหรับคนที่ยังไม่มี repository ในเครื่อง ให้ clone ก่อน:

```sh
git clone https://github.com/chutidxt/teamo.git
cd teamo
```

ก่อนเริ่มงาน ให้ตรวจว่าไม่มีงานค้างในเครื่อง แล้วดึง branch และสลับไป branch ของตนเอง ตัวอย่างสำหรับ Max (คนอื่นเปลี่ยนชื่อ branch):

```sh
git fetch origin
git switch codex/max
git merge origin/main
```

ทำงานตาม Issue ตรวจไฟล์ที่จะส่ง แล้ว commit และ push:

```sh
git status
git add <file-path>
git commit -m "docs: describe the change"
git push origin codex/max
```

เปิด Pull Request จาก branch ของตนเองเข้า `main` เชื่อม Issue และให้เพื่อน review อย่างน้อย 1 คนก่อน merge หลัง merge ให้ทุกคนดึง `main` ล่าสุดด้วยขั้นตอนข้างต้น หากมี conflict ให้แก้และตรวจร่วมกับเจ้าของส่วนก่อนส่งต่อ เมื่อใช้ branch ส่วนตัวต่อเนื่อง ให้ใช้ merge commit สำหรับ PR เหล่านี้เพื่อให้ประวัติของ branch กับ `main` เชื่อมกัน; squash merge ใช้กับ branch แยกตามงานที่เลิกใช้หลัง merge

การ sync ฉบับเอกสารและการจัดงานทีมขึ้น `main` โดยตรงเป็นข้อยกเว้นตามคำสั่งเจ้าของ repository งานถัดไปใช้ Pull Request ตามกติกาปกติ

branch ตามงานที่เริ่มจาก `main` เช่น `docs/max/10-profile-flow` ให้ใช้ squash merge แล้วเลิกใช้ branch นั้น ส่วน branch `codex/max`, `codex/bigc`, `codex/opal` ที่ใช้ต่อเนื่องให้ใช้ merge commit และไม่ลบอัตโนมัติ ห้าม squash แล้วนำ branch เดิมกลับมาส่งงานซ้ำโดยไม่จัดประวัติใหม่

## Repository settings checklist

- เชิญสมาชิกทีมด้วยสิทธิ์ Write เท่าที่จำเป็น
- ป้องกัน `main` ด้วย ruleset: บังคับ Pull Request และอย่างน้อย 1 approval; เพิ่ม required check `quality` หลังทีมตั้งค่า CI ที่รันได้แล้ว
- ห้าม force push และห้ามลบ `main`
- ใช้ CODEOWNERS เป็นค่าเริ่มต้น และอัปเดตเมื่อแบ่ง ownership หลังเชิญสมาชิกครบ
- เมื่อเริ่มมี dependencies ให้เปิด Dependabot security updates; major version upgrades ต้องเป็นงานที่ทีมตั้งใจทำและทดสอบแยก

## Suggested ownership

ใช้แผนส่วนที่ 1–3 ใน `CONTRIBUTING.md` และ Issues ที่เชื่อมจาก [คู่มือเริ่มงานทีม](team-start.md) เป็นจุดเริ่มต้น รอเจ้าของจับคู่ชื่อกับงานและผู้ review; CODEOWNERS กลางระบุ Max/Opal ที่เข้าถึงแล้ว ส่วน BigC เพิ่มหลังรับคำเชิญและแบ่ง ownership

## สถานะการป้องกัน main

ตรวจเมื่อ 14 ตุลาคม 2026: repository เป็น Private และ GitHub ปฏิเสธการอ่าน/ตั้ง rulesets กับ branch protection ด้วยข้อจำกัดแพ็กเกจ จึงยังไม่มีการยืนยันว่ากฎบังคับใช้ได้จริง การสร้าง Ruleset ที่มีข้อความเตือนว่าจะไม่ enforce ไม่ถือว่าป้องกันแล้ว

ติดตาม [Issue #16](https://github.com/chutidxt/teamo/issues/16) โดยเจ้าของเลือกแพ็กเกจที่รองรับ Private repo ก่อน ไม่เปลี่ยนเป็น Public หรือสมัครแพ็กเกจโดยอัตโนมัติ

ค่าที่ต้องตั้งเมื่อเปิดใช้งานได้: target เฉพาะ `main`, enforcement `Active`, bypass ว่าง, บังคับ PR + 1 approval, ยกเลิก approval เก่าเมื่อมี commit เพิ่ม, resolve review threads ก่อน merge, ห้าม force push และลบ `main` ไม่บังคับ CODEOWNERS approval จนมีผู้ review ที่ยืนยันแล้ว และไม่เพิ่ม required check `quality` จน CI รันจริง

ระหว่างรอ ให้ทีมปฏิบัติตาม PR/review ด้วยข้อตกลง; ยังไม่ใช่ข้อบังคับทางเทคนิค

## Automated quality check

The [CI workflow](../.github/workflows/ci.yml) adds the `quality` check for TypeScript and production builds. See [continuous integration](continuous-integration.md) for triggers, scope and troubleshooting. Wait for a successful GitHub run and a supporting repository plan before making it a required status check. Peer approval remains required by the team agreement.
