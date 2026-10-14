# GitHub workflow

## Board

ใช้ GitHub Issues เป็นหน่วยงานหนึ่งชิ้น แต่ละ issue ควรมี user story, acceptance criteria, งานฐานข้อมูลที่กระทบ และภาพ/reference สำหรับงาน UI

## Branch and PR

- `main` ต้องพร้อม demo เสมอและห้าม push ตรง
- branch: `feat/...`, `fix/...`, `docs/...`, `chore/...`
- PR ทำเรื่องเดียว เชื่อม issue และต้องผ่าน CI เมื่อทีมตั้งค่าระบบตรวจโค้ดแล้ว
- งาน UI แนบภาพ desktop/mobile
- งาน schema อธิบาย migration, RLS และวิธี rollback
- อย่างน้อย 1 approval ก่อน squash merge

## Branch สำหรับทีม

- Max: `codex/max`
- BigC: `codex/bigc`
- Opal: `codex/opal`

ทั้งสาม branch เริ่มจาก `main` ฉบับเอกสารเดียวกัน ชื่อ branch ระบุผู้ใช้งาน ยังไม่ได้กำหนดว่าใครรับงานส่วนที่ 1–3 ใน `CONTRIBUTING.md` และไม่ได้ให้สิทธิ์เข้าถึง repository; ต้องเชิญด้วย GitHub username ของแต่ละคนแยกต่างหาก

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

การ sync ฉบับเอกสารขึ้น `main` โดยตรงครั้งนี้เป็นข้อยกเว้นตามคำสั่งเจ้าของ repository งานถัดไปใช้ Pull Request ตามกติกาปกติ

## Repository settings checklist

- เชิญสมาชิกทีมด้วยสิทธิ์ Write เท่าที่จำเป็น
- ป้องกัน `main` ด้วย ruleset: บังคับ Pull Request และอย่างน้อย 1 approval; เพิ่ม required check `quality` หลังทีมตั้งค่า CI ที่รันได้แล้ว
- ห้าม force push และห้ามลบ `main`
- ใช้ CODEOWNERS เป็นค่าเริ่มต้น และอัปเดตเมื่อแบ่ง ownership หลังเชิญสมาชิกครบ
- เมื่อเริ่มมี dependencies ให้เปิด Dependabot security updates; major version upgrades ต้องเป็นงานที่ทีมตั้งใจทำและทดสอบแยก

## Suggested ownership

ใช้ข้อเสนอแบ่งงาน 3 ส่วนใน `CONTRIBUTING.md` เป็นจุดเริ่มต้น และให้ทีมระบุเจ้าของงานกับผู้ review ในแต่ละ Issue ปัจจุบันยังไม่ได้กำหนดผู้รับผิดชอบจริงหรือตั้งค่า GitHub ผ่านเอกสารนี้
