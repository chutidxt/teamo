# Teamo design system

## Direction

บุคลิกของ Teamo คือเป็นมิตร น่าเชื่อถือ สดใหม่ และช่วยให้ “เริ่มทำงานร่วมกัน” ได้ง่าย ใช้พื้นที่ว่างชัดเจน การ์ดเรียบ และสีเขียวเป็น action หลัก สีเหลืองใช้เป็น accent เท่านั้น

## Tokens

Token ทั้งหมดอยู่ใน `src/app/globals.css` ห้ามใส่ hex color หรือ shadow แบบเฉพาะหน้าใน feature component

- Primary: เขียวสำหรับ action, link และสถานะสำคัญ
- Accent: เหลืองสำหรับจุดเน้นขนาดเล็ก
- Background/Card/Muted: ผิวพื้นและลำดับชั้นของข้อมูล
- Radius: ใช้ `rounded-md`, `rounded-lg`, `rounded-xl`
- Typography: IBM Plex Sans Thai สำหรับเนื้อหา; Manrope สำหรับคำสั้น/หัวเรื่องละติน

## Component rules

- เริ่มจาก primitive ใน `src/components/ui`
- ทุก interactive element ต้องใช้ keyboard ได้และมี visible focus
- ปุ่มหลักหนึ่ง action ต่อ section; action รองใช้ `secondary`, `outline` หรือ `ghost`
- ฟอร์มต้องมี label, help/error text และสถานะ loading/disabled
- หน้า data-driven ต้องออกแบบ loading, empty, error และ success state
- Touch target ขั้นต่ำ 44×44 px และ contrast ต้องอ่านได้
- ออกแบบ mobile-first แล้วตรวจที่ 375, 768 และ 1280 px

เมื่อ pattern ใหม่เกิดซ้ำอย่างน้อย 2 จุด ให้ย้ายเป็น reusable component และบันทึกการตัดสินใจในเอกสารนี้

## MVP patterns

- `Field`, `Input`, `Select`, `Textarea`: label, help text, minimum touch target และ focus ring เดียวกัน
- `ActionForm` + `SubmitButton`: Server Action feedback กับ pending state โดย client state จำกัดอยู่ที่ฟอร์มและรายการตำแหน่งที่เพิ่ม/ลบได้
- `PageHeading`, `ProjectCard`, `EmptyState`, `Notice`: โครงหน้า รายการ และข้อความสถานะที่ใช้ซ้ำ
- Navigation จัดสองแถวบน mobile และเลื่อนเมนูได้โดยไม่ทำให้หน้า overflow; body ใช้ IBM Plex Sans Thai โดยตรงเพื่อให้ฟอนต์ไทยและละตินไม่ย้อนเป็น default ของ browser
- ภาพตรวจหน้าจอ desktop/mobile อยู่ใน `docs/screenshots` และผล E2E สร้างใน `work/screenshots`
