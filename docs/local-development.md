# Docker และ Supabase local สำหรับทีม

โครงนี้เป็นงานตั้งสภาพแวดล้อมที่เจ้าของมอบหมายเมื่อ 15 ตุลาคม 2026 ยังไม่มี Next.js app, ตารางผลิตภัณฑ์, RLS ของ Teamo หรือข้อมูลนักศึกษาจริง ใช้ Supabase CLI จัดการ containers จึงไม่ต้องเขียน Dockerfile/Compose ซ้ำ

## สิ่งที่แต่ละคนต้องมี

- Docker Desktop ที่เปิดและรัน Linux containers; Windows ใช้ WSL 2 ตาม [คู่มือ Docker](https://docs.docker.com/desktop/setup/install/windows-install/)
- Node.js 24; เวอร์ชันอ้างอิง `24.18.0` ใน `.nvmrc` และ npm `11.16.0`
- Git และสิทธิ์เข้า repository

Supabase CLI ตรึงที่ `2.121.0` ใน package.json/lockfile ไม่ต้องติดตั้งแบบ global และไม่ต้อง login/link ไป Supabase cloud เพื่อรัน local ตาม [คู่มือ CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)

## เริ่มครั้งแรก: Max, BigC และ Opal ทำเหมือนกัน

1. Clone repo หรือดึง `main` ล่าสุด โดยเก็บ/commit งานค้างก่อนเปลี่ยน branch
2. เปิด Docker Desktop แล้วเปิด terminal ในโฟลเดอร์ repo
3. ตรวจ Node และ Docker แล้วติดตั้งจาก lockfile:

```sh
node --version
docker version
npm ci
npm run db:start
```

`docker version` ต้องแสดงทั้ง Client และ Server ครั้งแรกอาจใช้เวลาขณะดาวน์โหลด images ไม่ต้องรัน `supabase init` อีก เพราะ repo มี config กลางแล้ว

4. เปิด Supabase Studio ที่ http://127.0.0.1:55323 ตรวจว่าเปิดได้ ฐานข้อมูลผลิตภัณฑ์ยังว่างเป็นสถานะปกติ
5. เมื่อเริ่มงาน frontend ค่อยคัดลอก `.env.example` เป็น `.env.local` เติม local publishable key ของเครื่องตัวเองจาก `npm run db:status` และใช้ URL `http://127.0.0.1:55321` ตอนนี้ยังไม่มีเว็บให้รันหรือใช้ไฟล์ env

ห้ามใส่ secret/service-role key ในตัวแปร `NEXT_PUBLIC_` หรือ commit `.env.local` ไม่ต้องส่ง keys, Docker volumes หรือฐานข้อมูลในเครื่องให้เพื่อน

## คำสั่งประจำวัน

```sh
npm run db:start
npm run db:status
npm run db:stop
```

`db:stop` หยุดเฉพาะ stack ของ repo นี้และเก็บข้อมูล local ตามพฤติกรรม CLI ไม่ใช้ `--all` หรือ `--no-backup` ไม่มีคำสั่ง deploy หรือเชื่อม remote ใน scripts ของ repo

โครงนี้ชื่อ `teamo-local` ใช้ API `55321`, Postgres `55322`, Studio `55323`, กล่องทดสอบอีเมล `55324`, shadow database `55320` เพื่อแยกจากเดโมเดิม `teamo`/`teamo-example` ในเครื่อง Max ทุกคนใช้เลขพอร์ตเดียวกันได้เพราะอยู่คนละเครื่อง

Docker อาจ publish พอร์ตบนทุก network interface ตาม runtime ปัจจุบัน อย่าเปิดพอร์ตเหล่านี้ให้เข้าจากอินเทอร์เน็ตหรือใช้โครงนี้แทน production ให้ใช้ข้อมูลสมมติเท่านั้น

หนึ่งเครื่องใช้ stack นี้หนึ่งชุดได้ หากเปิดหลาย checkout/branch พร้อมกัน จะเชื่อม stack เดียวกัน จึงไม่สลับ config/migrations แล้ว reset ระหว่างมีอีก checkout ใช้งานอยู่

## สิ่งที่ตั้งไว้และงานถัดไป

- เปิด Postgres, Data API, Auth infrastructure, Studio และ local email viewer
- ปิด signups และ anonymous sign-ins ไว้ก่อน การรัน Auth service ไม่ได้เลือกวิธี Login หรือสรุป D-001 ให้ทีม
- ปิด Analytics/Vector log collector, Realtime, Storage และ Edge Runtime ที่ยังไม่มีงานใช้ เปิดผ่าน PR เมื่อฟีเจอร์ที่มอบหมายต้องใช้
- ตั้ง `api.auto_expose_new_tables = false` ตารางใหม่ต้องมี explicit grants และ RLS/database functions ตามข้อตกลงสิทธิ์ ก่อนเรียกผ่าน API
- มีตำแหน่ง `supabase/migrations/` พร้อมคำแนะนำ แต่ยังไม่มี SQL migrations หรือ seed ของ 10 ตาราง
- seed ปิดอยู่ `docs/mock-data.json` เป็นตัวอย่าง UI ไม่ใช่ seed ฐานข้อมูล

เมื่อทีมเริ่มงานฐานข้อมูล ให้เจ้าของแต่ละส่วนเพิ่ม migrations/RLS แล้วผู้ประสาน schema รวมตรวจตาม [contract](data-contract.md) และ [ข้อสรุปผลิตภัณฑ์](open-decisions.md) เพิ่ม seed สมมติที่ตรวจแล้ว และ regenerate database types เมื่อเริ่มมี app/types

หลังดึง migrations ของเพื่อน ใช้คำสั่งด้านล่างเฉพาะเมื่อตั้งใจสร้างฐานข้อมูล local ใหม่:

```sh
npm run db:reset
```

คำสั่งนี้ระบุ `--local` และลบข้อมูลทดลองของ stack `teamo-local` แล้วสร้างใหม่จาก migrations/seed จึงต้องเก็บข้อมูลทดลองที่ต้องการก่อน ห้ามแก้ migration ที่เพื่อนใช้แล้ว และไม่ใช้ `--linked`/remote reset ในงาน local ตาม [workflow Supabase](https://supabase.com/docs/guides/local-development/cli-workflows)

ยังไม่มี `npm run check`, `npm run build` หรือ `npm run dev` ของ frontend ให้เพิ่มเมื่อได้รับมอบหมายงานตั้งโครง Next.js/CI

## เมื่อมีปัญหา

- **Docker Server ไม่ขึ้น:** เปิด Docker Desktop รอ engine พร้อม แล้วลอง `docker version`; Windows ตรวจ WSL 2/virtualization ตามคู่มือ Docker
- **พอร์ตถูกใช้งาน:** ตรวจ `docker ps` และโปรแกรมที่ใช้พอร์ตของ stack นี้ อย่าลบ containers/volumes ของเดโมหรือโปรเจกต์อื่น แก้พอร์ตกลางผ่าน PR หากจำเป็น
- **เครื่องช้าหรือ RAM ไม่พอ:** ปิด stack อื่นที่ไม่ใช้ด้วยคำสั่ง stop จากโฟลเดอร์ของ stack นั้น โดยเก็บข้อมูลไว้ โครงนี้ปิดบริการเสริมไว้แล้ว
- **stack เดิมมี log collector restart ซ้ำ:** เป็นคนละ project_id กับโครงนี้ อย่าใช้ docker prune หรือ stop --all เพื่อแก้ ตรวจจากโฟลเดอร์/เวอร์ชัน CLI ของเดโมนั้นแยกต่างหาก
- **ต้องอัปเกรด CLI/Postgres:** ทำงานแยกและสำรองข้อมูล local ก่อน ไม่แก้ version ต่างคนต่างทำกลางงาน ตรวจ upgrade guidance ของ Supabase และให้ทีมตรวจ package/config/lockfile ด้วยกัน

เครื่องแต่ละคนมีฐานข้อมูลของตัวเอง แม้ schema/seed ตรงกัน การเพิ่มข้อมูลในเครื่อง Max ไม่ปรากฏในเครื่องเพื่อน การทดสอบร่วมบนฐานเดียวกันเป็นงานตั้ง shared Development environment แยกภายหลัง
