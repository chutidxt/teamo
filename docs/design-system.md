# Teamo design system

## Direction

บุคลิกของ Teamo คือเป็นมิตร น่าเชื่อถือ สดใหม่ และช่วยให้ “เริ่มทำงานร่วมกัน” ได้ง่าย ใช้พื้นที่ว่างชัดเจน การ์ดเรียบ และสีเขียวเป็น action หลัก สีเหลืองใช้เป็น accent เท่านั้น

## Tokens

ปัจจุบันยังไม่มี tokens หรือ UI components ที่ implement แล้ว เมื่อเริ่มงาน UI ให้ทีมกำหนด tokens กลางใน `src/app/globals.css` และ components ใน `src/components/ui` ก่อนนำไปใช้กับฟีเจอร์ ห้ามใส่ hex color หรือ shadow แบบเฉพาะหน้าใน feature component

- Primary: เขียวสำหรับ action, link และสถานะสำคัญ
- Accent: เหลืองสำหรับจุดเน้นขนาดเล็ก
- Background/Card/Muted: ผิวพื้นและลำดับชั้นของข้อมูล
- Radius: ใช้ `rounded-md`, `rounded-lg`, `rounded-xl`
- Typography: IBM Plex Sans Thai สำหรับเนื้อหา; Manrope สำหรับคำสั้น/หัวเรื่องละติน

## Component rules

- เมื่อมี primitive ใน `src/components/ui` แล้ว ให้ reuse ก่อนสร้างใหม่
- ทุก interactive element ต้องใช้ keyboard ได้และมี visible focus
- ปุ่มหลักหนึ่ง action ต่อ section; action รองใช้ `secondary`, `outline` หรือ `ghost`
- ฟอร์มต้องมี label, help/error text และสถานะ loading/disabled
- หน้า data-driven ต้องออกแบบ loading, empty, error และ success state
- Touch target ขั้นต่ำ 44×44 px และ contrast ต้องอ่านได้
- ออกแบบ mobile-first แล้วตรวจที่ 375, 768 และ 1280 px

เมื่อ pattern ใหม่เกิดซ้ำอย่างน้อย 2 จุด ให้ย้ายเป็น reusable component และบันทึกการตัดสินใจในเอกสารนี้
