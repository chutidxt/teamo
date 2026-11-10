# Docker และ Supabase local สำหรับทีม

คู่มือรันเว็บและ Supabase บนเครื่องตัวเอง ใช้ Supabase CLI จัดการ containers จึงไม่ต้องเขียน Dockerfile/Compose เอง

## สิ่งที่แต่ละคนต้องมี

- Docker Desktop ที่เปิดและรัน Linux containers; Windows ใช้ WSL 2 ตาม [คู่มือ Docker](https://docs.docker.com/desktop/setup/install/windows-install/)
- Node.js 24; เวอร์ชันอ้างอิง `24.18.0` ใน `.nvmrc` และ npm `11.16.0`
- Git และสิทธิ์เข้า repository

Supabase CLI ตรึงที่ `2.121.0` ใน package.json/lockfile ไม่ต้องติดตั้งแบบ global และไม่ต้อง login/link ไป Supabase cloud เพื่อรัน local ตาม [คู่มือ CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)

## เริ่มครั้งแรก

1. Clone repo หรือดึง `main` ล่าสุด โดยเก็บ/commit งานค้างก่อนเปลี่ยน branch
2. เปิด Docker Desktop แล้วเปิด terminal ในโฟลเดอร์ repo
3. ตรวจ Node และ Docker แล้วติดตั้งจาก lockfile:

```sh
node --version
docker version
npm install
npm run db:start
npm run db:migrate
```

`docker version` ต้องแสดงทั้ง Client และ Server ครั้งแรกอาจใช้เวลาขณะดาวน์โหลด images ไม่ต้องรัน `supabase init` อีก เพราะ repo มี config กลางแล้ว

4. คัดลอก `.env.example` เป็น `.env.local` แล้วเติม Publishable key ของเครื่องตัวเองจาก `npm run db:status`
5. รันเว็บ:

```sh
npm run dev
```

6. เปิด http://localhost:3000 สมัครด้วยอีเมลที่ลงท้าย `@kmutt.ac.th` (อีเมลไม่ได้ส่งออกไปจริง) แล้วเปิด http://127.0.0.1:55324 เพื่อกดลิงก์ยืนยัน จากนั้นกรอกโปรไฟล์และเลือก Skill

ห้ามใส่ secret/service-role key ในตัวแปร `NEXT_PUBLIC_` หรือ commit `.env.local` ไม่ต้องส่ง keys, Docker volumes หรือฐานข้อมูลในเครื่องให้เพื่อน

## คำสั่งประจำวัน

```sh
npm run db:start      # เปิด Supabase
npm run dev           # เปิดเว็บ
npm run check         # ตรวจ TypeScript ก่อน commit
npm run db:status     # ดู URL และ key
npm run db:stop       # ปิด Supabase เมื่อเลิกงาน
```

`db:stop` หยุดเฉพาะ stack ของ repo นี้และเก็บข้อมูล local ตามพฤติกรรม CLI ไม่ใช้ `--all` หรือ `--no-backup` ไม่มีคำสั่ง deploy หรือเชื่อม remote ใน scripts ของ repo

โครงนี้ชื่อ `teamo-local` ใช้ API `55321`, Postgres `55322`, Studio `55323`, กล่องทดสอบอีเมล `55324`, shadow database `55320` เพื่อแยกจากเดโมเดิม `teamo`/`teamo-example` ในเครื่อง Max ทุกคนใช้เลขพอร์ตเดียวกันได้เพราะอยู่คนละเครื่อง

Docker อาจ publish พอร์ตบนทุก network interface ตาม runtime ปัจจุบัน อย่าเปิดพอร์ตเหล่านี้ให้เข้าจากอินเทอร์เน็ตหรือใช้โครงนี้แทน production ให้ใช้ข้อมูลสมมติเท่านั้น

หนึ่งเครื่องใช้ stack นี้หนึ่งชุดได้ หากเปิดหลาย checkout/branch พร้อมกัน จะเชื่อม stack เดียวกัน จึงไม่สลับ config/migrations แล้ว reset ระหว่างมีอีก checkout ใช้งานอยู่

## สิ่งที่ตั้งไว้และงานถัดไป

- เปิด Postgres, Data API, Auth, Studio และกล่องอีเมลทดสอบ (Mailpit)
- เปิดการสมัครแบบ email/password ต้องยืนยันอีเมล และรหัสผ่านอย่างน้อย 8 ตัว ปิด anonymous sign-ins
- ลิงก์ในอีเมลพากลับมาที่ `http://localhost:3000/**` ได้ทุกหน้า
- ปิด Analytics/Vector log collector, Realtime, Storage และ Edge Runtime ที่ยังไม่มีงานใช้ เปิดผ่าน PR เมื่อฟีเจอร์ต้องใช้
- ตั้ง `api.auto_expose_new_tables = false` ตารางใหม่ต้องมี explicit grants และ RLS/database functions ตามข้อตกลงสิทธิ์ ก่อนเรียกผ่าน API
- `supabase/migrations/` มี migrations ของ 10 ตาราง, RLS, views และฟังก์ชันแล้ว
- seed เปิดอยู่ (`supabase/seed.sql`) มีเฉพาะข้อมูลกลาง ไม่มีผู้ใช้หรือข้อมูลนักศึกษา `docs/mock-data.json` เป็นตัวอย่าง UI ไม่ใช่ seed ฐานข้อมูล

การเปลี่ยน schema ให้เพิ่ม migration ใหม่ผ่านคนที่ 2 ตาม [contract](data-contract.md) แล้วรัน `npm run db:migrate` และ `npm run db:types` เพื่ออัปเดต schema โดยเก็บข้อมูล local เดิมและสร้าง `src/types/database.ts` ใหม่

หลังดึง migrations ของเพื่อน ใช้คำสั่งด้านล่างเฉพาะเมื่อตั้งใจสร้างฐานข้อมูล local ใหม่:

```sh
npm run db:reset
```

คำสั่งนี้ระบุ `--local` และลบข้อมูลทดลองของ stack `teamo-local` แล้วสร้างใหม่จาก migrations/seed จึงต้องเก็บข้อมูลทดลองที่ต้องการก่อน ห้ามแก้ migration ที่เพื่อนใช้แล้ว และไม่ใช้ `--linked`/remote reset ในงาน local ตาม [workflow Supabase](https://supabase.com/docs/guides/local-development/cli-workflows)

## เมื่อมีปัญหา

- **หน้าเว็บขึ้นว่ายังไม่ได้ตั้งค่า Supabase:** ยังไม่มี `.env.local` หรือยังไม่ได้ใส่ Publishable key
- **`npm run check` ขึ้น error ใน `.next/`:** ลบโฟลเดอร์ `.next` แล้วรันใหม่ (`rm -rf .next`)
- **แก้ `config.toml` แล้วไม่มีผล:** ต้องรัน `npm run db:stop` แล้ว `npm run db:start` ใหม่

- **Docker Server ไม่ขึ้น:** เปิด Docker Desktop รอ engine พร้อม แล้วลอง `docker version`; Windows ตรวจ WSL 2/virtualization ตามคู่มือ Docker
- **พอร์ตถูกใช้งาน:** ตรวจ `docker ps` และโปรแกรมที่ใช้พอร์ตของ stack นี้ อย่าลบ containers/volumes ของเดโมหรือโปรเจกต์อื่น แก้พอร์ตกลางผ่าน PR หากจำเป็น
- **เครื่องช้าหรือ RAM ไม่พอ:** ปิด stack อื่นที่ไม่ใช้ด้วยคำสั่ง stop จากโฟลเดอร์ของ stack นั้น โดยเก็บข้อมูลไว้ โครงนี้ปิดบริการเสริมไว้แล้ว
- **stack เดิมมี log collector restart ซ้ำ:** เป็นคนละ project_id กับโครงนี้ อย่าใช้ docker prune หรือ stop --all เพื่อแก้ ตรวจจากโฟลเดอร์/เวอร์ชัน CLI ของเดโมนั้นแยกต่างหาก
- **ต้องอัปเกรด CLI/Postgres:** ทำงานแยกและสำรองข้อมูล local ก่อน ไม่แก้ version ต่างคนต่างทำกลางงาน ตรวจ upgrade guidance ของ Supabase และให้ทีมตรวจ package/config/lockfile ด้วยกัน

เครื่องแต่ละคนมีฐานข้อมูลของตัวเอง แม้ schema/seed ตรงกัน การเพิ่มข้อมูลในเครื่อง Max ไม่ปรากฏในเครื่องเพื่อน การทดสอบร่วมบนฐานเดียวกันเป็นงานตั้ง shared Development environment แยกภายหลัง
