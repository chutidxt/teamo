# GitHub workflow

## Issues

ใช้ GitHub Issues เป็นหน่วยงานหนึ่งชิ้น แต่ละ issue ควรมีสิ่งที่ต้องทำ เกณฑ์ว่าเสร็จเมื่อไหร่ และภาพจาก Figma ถ้าเป็นงาน UI

## Branch

แตก branch ใหม่จาก `main` ทุกครั้งที่เริ่มงานชิ้นใหม่ ตั้งชื่อตามงานที่ทำ ไม่ใช้ branch ส่วนตัวแล้ว

| ประเภท | ใช้เมื่อ | ตัวอย่าง |
|---|---|---|
| `feat/...` | เพิ่มหน้าหรือฟีเจอร์ | `feat/project-detail`, `feat/explore-filter` |
| `fix/...` | แก้บั๊ก | `fix/login-error`, `fix/navbar-mobile` |
| `docs/...` | แก้เอกสาร | `docs/update-readme` |
| `chore/...` | งานอื่นที่ไม่ใช่ฟีเจอร์ เช่น ตั้งค่า, จัดไฟล์ | `chore/simplify-repo` |

ชื่อ branch ใช้ตัวพิมพ์เล็กคั่นด้วย `-` และสั้นพอให้รู้ว่าทำอะไร

## ขั้นตอนทำงาน

**1. เริ่มงานใหม่**

```sh
git checkout main
git pull
git checkout -b feat/project-detail
```

**2. ระหว่างทำ** commit บ่อย ๆ ได้ ตรวจไฟล์ก่อนทุกครั้ง

```sh
git status
git add <ชื่อไฟล์>
git commit -m "feat: add project detail page"
```

ใช้ `git add ชื่อไฟล์` แทน `git add .` จะได้ไม่เผลอใส่ `.env.local` หรือไฟล์ที่ไม่เกี่ยว

**3. ส่งงาน**

```sh
npm run check
git push -u origin feat/project-detail
```

แล้วเปิด Pull Request เข้า `main` บน GitHub

**4. หลัง merge** ลบ branch นั้นทิ้ง แล้วเริ่มงานถัดไปจาก `main` ล่าสุด (กลับไปข้อ 1)

ถ้า PR ที่ merge มี migration ใหม่ ให้รัน `npm run db:migrate` หลัง `git pull` เพื่อเก็บข้อมูล local เดิม ส่วน `db:reset` ใช้เฉพาะเมื่อตั้งใจสร้างฐาน local ใหม่และเก็บข้อมูลที่ต้องการแล้ว ตาม [คู่มือ local](local-development.md)

## Commit message

ขึ้นต้นด้วยประเภทเหมือนชื่อ branch แล้วตามด้วยสิ่งที่ทำเป็นภาษาอังกฤษ

```text
feat: add project card component
fix: show error when email is already used
docs: update local setup steps
```

## Pull Request

- PR หนึ่งอันทำเรื่องเดียว เชื่อม Issue ที่เกี่ยวข้อง (เช่น `Closes #12`)
- `npm run check` ต้องผ่าน
- งาน UI แนบภาพหน้าจอทั้งคอมและมือถือ
- งานฐานข้อมูลบอกว่าเพิ่ม migration อะไร
- ให้เพื่อน review อย่างน้อย 1 คน แล้วกด **Squash and merge**

## ถ้าเจอ conflict

ดึง `main` ล่าสุดเข้า branch ของตัวเอง แล้วแก้ไฟล์ที่ชนกัน

```sh
git checkout main
git pull
git checkout feat/project-detail
git merge main
```

ถ้าไฟล์ที่ชนเป็นงานของเพื่อน ให้คุยกับเจ้าของส่วนนั้นก่อนตัดสินใจว่าจะเก็บอันไหน

## การตั้งค่า repository

- สมาชิกทีมมีสิทธิ์ Write
- ห้าม push ตรงเข้า `main` และห้าม force push `main`
- ตอนนี้ repository เป็น Private และ GitHub แพ็กเกจฟรีตั้ง branch protection ไม่ได้ ([Issue #16](https://github.com/chutidxt/teamo/issues/16)) กติกาด้านบนจึงเป็นข้อตกลงของทีม ไม่ได้บังคับทางเทคนิค
