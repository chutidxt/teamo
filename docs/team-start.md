# เริ่มงานทีม Teamo

ปรับแผนเมื่อ 15 ตุลาคม 2026 repository อยู่ช่วงเอกสารและเตรียมงาน ยังไม่มีการอนุญาตให้เริ่ม implementation จากการจัด Issues ครั้งนี้

ต่อมาเจ้าของมอบหมายงานตั้ง Docker/Supabase local โดยเฉพาะ โครงและคู่มือพร้อมใน [local-development.md](local-development.md) งานนี้เพิ่มเฉพาะ infrastructure ไม่ได้อนุญาตให้เริ่มฟีเจอร์หรือสร้าง schema แทนทีม

## สมาชิกและงานแรก

เจ้าของยืนยันบัญชีสมาชิกแล้ว แต่จะระบุเองว่าใครรับงานส่วนที่ 1–3 จึงยังไม่จับคู่ชื่อกับงานหรือผู้ review ทุกคนทำทั้ง UI, logic, สิทธิ์และ tests ของส่วนตนตาม [แผนแบ่งงาน](../CONTRIBUTING.md)

- **Max** — เจ้าของ repo `chutidxt`, branch `codex/max`
- **BigC** — `Tobiyoshi`, branch `codex/bigc`
- **Opal** — `orporpanggg`, branch `codex/opal`

- **ส่วนที่ 1 บัญชี/โปรไฟล์/ค้นหา** — งานแรก [#10](https://github.com/chutidxt/teamo/issues/10)
- **ส่วนที่ 2 โปรเจกต์/ตำแหน่ง** — งานแรก [#11](https://github.com/chutidxt/teamo/issues/11)
- **ส่วนที่ 3 ใบสมัคร/Board/ทีม** — งานแรก [#12](https://github.com/chutidxt/teamo/issues/12)

งานแรกเป็นการเตรียม flow, จุดส่งต่อข้อมูล และแผนทดสอบจาก [contract](data-contract.md) กับ [mock](mock-data.json) แต่ละ Issue มีเกณฑ์เสร็จแล้ว รอเจ้าของกำหนด assignee และผู้ review ไม่สร้างแอป migration หรือ CI จนได้รับมอบหมายให้เริ่มงาน implementation

## สมาชิกและสิทธิ์

สถานะที่ตรวจได้: Max (`chutidxt`) เป็น admin, Opal (`orporpanggg`) มีสิทธิ์ write, BigC (`Tobiyoshi`) มีคำเชิญ write รอรับ CODEOWNERS กลางระบุ Max/Opal ส่วน `/.github/` ให้ Max ดูแล เพิ่ม BigC หลังรับคำเชิญและแยก ownership หลังแบ่งงาน

ติดตามการยืนยันบัญชี การรับคำเชิญ การกำหนด assignee/CODEOWNERS และการป้องกัน `main` ใน [Issue #16](https://github.com/chutidxt/teamo/issues/16) การมี branch ส่วนตัวไม่ได้ให้สิทธิ์เข้า repo

## ก่อนเริ่มโค้ด

1. เจ้าของระบุว่า Max/BigC/Opal รับส่วนไหนและให้ใคร review แล้วตั้ง assignee ของ Issues ให้ตรงคน ให้ BigC รับคำเชิญ
2. ทำงานเตรียม #10–#12 จากข้อมูลจำลองและให้ผู้ review ตรวจ
3. D-002/D-003/D-004/D-009 ยืนยันแล้วใน [open decisions](open-decisions.md) และ contract: Skill ไม่ครบสมัครได้, หนึ่งตำแหน่งต่อโปรเจกต์, canceled/rejected แล้วสมัครใหม่ได้, เฉพาะเจ้าของที่ได้รับใบสมัครอ่านข้อมูลผู้สมัคร สรุปคำถามที่เหลือใน [#13](https://github.com/chutidxt/teamo/issues/13) กับ [#14](https://github.com/chutidxt/teamo/issues/14); [#15](https://github.com/chutidxt/teamo/issues/15) เก็บข้อสรุปกลุ่มใบสมัคร
4. เปิด Issue implementation ของโครง Next.js, schema ที่จำเป็น และ scripts/CI แยกชิ้น แล้วให้เจ้าของมอบหมายเริ่มงานอย่างชัดเจน โดยตกลงเวอร์ชันและคำสั่งร่วมกัน
5. เริ่มฟีเจอร์เป็น PR เล็กตาม [คู่มือ GitHub](github-workflow.md) และเชื่อมข้อมูลจริงทีละจุดหลังส่วนที่เกี่ยวข้องพร้อม

## PR จากงานเดิม

ตรวจเทียบกับ `main` ฉบับเอกสาร commit `1897efc` และหัว branch ของ PR ณ วันที่ตรวจ ใช้ diff เทียบ merge-base กับบริบท requirement เดิม; ไม่ได้ติดตั้งหรือรันเดโมใหม่

### Standards

- **[#5](https://github.com/chutidxt/teamo/pull/5)** (`8cfdfa7`): อัปเดต Actions major version ใน `.github/workflows/ci.yml` ที่ถูกลบจาก `main` แล้ว มี conflict และไม่มี workflow ปัจจุบันให้ปรับ จัดเป็นงานหมดความจำเป็น
- **[#9](https://github.com/chutidxt/teamo/pull/9)** (`ca6baab`): อัปเดต dependencies ใน `package.json`/lockfile ที่ถูกลบแล้ว มี conflict และไม่อยู่ในช่วงเอกสาร จัดเป็นงานหมดความจำเป็น
- **[#8](https://github.com/chutidxt/teamo/pull/8)** (`b0d25b8`): เปลี่ยน 73 ไฟล์เพื่อ implement MVP ทั้งแอป/ฐานข้อมูล/CI ขัดกับ phase ปัจจุบัน การอ่านจำนวนตำแหน่งแบบ anonymous และชื่อ filter/result ยังต้องปรับตาม D-010 และ contract ใหม่ก่อนนำกลับมาใช้ พบ migration ใหม่ การตรวจ Owner การล็อกจำนวนรับ และสมาชิกจาก ACCEPTED ตามหลักผลิตภัณฑ์

### Spec

- #5/#9 ไม่มีไฟล์เป้าหมายใน `main` ปัจจุบัน จึงไม่ควรนำกลับมารวมเพื่ออัปเดตเครื่องมือเดิม
- #8 มี routes, RPCs, demo fixtures และ tests สอดคล้องกับโจทย์เดโมเดิมใน [Issue #7](https://github.com/chutidxt/teamo/issues/7) โดยภาพรวม แต่ยังไม่ได้ยืนยัน runtime ในการตรวจครั้งนี้
- ADR-001 ของ branch เดโมเลือก email/password และ defaults สำหรับเดโมเท่านั้น ไม่ใช่ข้อสรุปผลิตภัณฑ์ปัจจุบัน ฟิลเตอร์และผลลัพธ์บางส่วน เช่น `q/type/role` และค่า string ว่างของโปรไฟล์ ต่างจาก contract ใหม่ที่ใช้ชื่อฟิลด์กลางและ `null` การนำกลับมาใช้ต้องแยกตามงานที่ได้รับมอบหมายและตรวจสิทธิ์ใหม่

ปิด PR #5/#8/#9 โดยไม่ merge และปิด Issue #7 ที่ถูกแทนด้วยแผนใหม่ เก็บ branch และประวัติไว้ โดยเฉพาะ `feat/complete-mvp` สำหรับอ่านเป็นตัวอย่าง การปิด #8 เป็นการเปลี่ยน scope ปัจจุบัน ไม่ใช่ข้อสรุปว่าเดโมเดิมใช้งานไม่ได้

## ข้อจำกัดที่ยังรอเจ้าของหรือทีม

- เจ้าของยังไม่ได้กำหนดว่าแต่ละคนรับงานส่วนไหน และไม่สามารถรับคำเชิญแทน BigC ได้
- D-001 ถึง D-012 ยืนยันแล้ว (D-003 แก้ไขเมื่อ 4 พฤศจิกายน 2026) เหลือเฉพาะโดเมนอีเมลของ D-001 ที่ยังรอตัดสินใจ
- GitHub ปฏิเสธ branch protection/rulesets สำหรับแพ็กเกจ Private repo ปัจจุบัน จึงต้องแก้ข้อจำกัดแพ็กเกจก่อนบังคับกฎได้จริง ไม่มีการเปลี่ยน repo เป็น Public หรือสมัครแพ็กเกจ
