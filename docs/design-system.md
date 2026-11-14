# Teamo design system

## Direction

บุคลิกของ Teamo คือเป็นมิตร น่าเชื่อถือ สดใหม่ และช่วยให้ “เริ่มทำงานร่วมกัน” ได้ง่าย ใช้พื้นที่ว่างชัดเจน การ์ดเรียบ และสีส้มจากโลโก้เป็น action หลัก สีน้ำเงินเข้มใช้กับตัวหนังสือและหัวข้อ (ตาม Figma ที่ส่ง Progress 1)

## Tokens

สีกำหนดไว้ใน `src/app/globals.css` ใช้ผ่าน class ของ Tailwind เช่น `bg-primary`, `text-navy`, `border-border` ห้ามใส่ hex color หรือ shadow ตรง ๆ ในหน้าฟีเจอร์

### สีหลักของเว็บไซต์ (พื้นหลัง)

| ชื่อ | Hex | ใช้กับ |
|---|---|---|
| Warm White | `#FFFAF6` | พื้นหลังหน้าเว็บ |
| Pure White | `#FFFFFF` | การ์ด กล่อง ฟอร์ม |
| Soft Peach | `#FFF0E8` | พื้นหลังส่วนที่อยากเน้น เช่น banner, badge, แถวที่เลือก |

### สีประจำแบรนด์

| ชื่อ | Hex | ใช้กับ |
|---|---|---|
| TEAMO Orange | `#FF5417` | ปุ่มหลัก ลิงก์ สถานะสำคัญ |
| Navy | `#101F33` | ตัวหนังสือหลัก หัวข้อ Navbar |
| Light Orange | `#FF8A5B` | hover ของปุ่มส้ม ไอคอน จุดเน้นเล็ก ๆ |

### สีประกอบ

| ชื่อ | Hex | ใช้กับ |
|---|---|---|
| Gray BG | `#F5F5F4` | พื้นหลังรอง ช่อง input ที่ปิดใช้งาน |
| Gray Text | `#64748B` | ตัวหนังสือรอง คำอธิบาย placeholder |
| Border | `#E7E5E4` | เส้นขอบ เส้นแบ่ง |

ข้อควรระวัง: ตัวหนังสือขาวบนพื้น TEAMO Orange อ่านยากถ้าตัวเล็ก ให้ใช้ตัวหนา (font-weight 600 ขึ้นไป) และไม่ใช้ Light Orange เป็นสีตัวหนังสือบนพื้นขาว

### อื่น ๆ

- Radius: ใช้ `rounded-md`, `rounded-lg`, `rounded-xl`
- Typography: Inter (ตัวอังกฤษ) + Noto Sans Thai (ตัวไทย) ตั้งไว้ทั้งเว็บใน `src/app/layout.tsx` แล้ว
- โลโก้: `<Logo />` (ตัว T + TEAMO) และ `<LogoMark />` (ตัว T อย่างเดียว) ใน `src/components/layout/logo.tsx` เป็น SVG ที่ใช้สีจาก `globals.css`

## Component rules

- เมื่อมี primitive ใน `src/components/ui` แล้ว ให้ reuse ก่อนสร้างใหม่
- ทุก interactive element ต้องใช้ keyboard ได้และมี visible focus
- ปุ่มหลักหนึ่ง action ต่อ section; action รองใช้ `secondary`, `outline` หรือ `ghost`
- ฟอร์มต้องมี label, help/error text และสถานะ loading/disabled
- หน้า data-driven ต้องออกแบบ loading, empty, error และ success state
- Touch target ขั้นต่ำ 44×44 px และ contrast ต้องอ่านได้
- ออกแบบ mobile-first แล้วตรวจที่ 375, 768 และ 1280 px

เมื่อ pattern ใหม่เกิดซ้ำอย่างน้อย 2 จุด ให้ย้ายเป็น reusable component และบันทึกการตัดสินใจในเอกสารนี้

## Shared application components

`FilterTabs` owns the filter button markup, counts, pressed state and focus styling. Each feature retains its own filtering and focus recovery; option refs point to the actual buttons. Wrapping and horizontal scrolling remain selectable to preserve the existing page layouts.

`InitialsAvatar` renders the shared monogram span. Callers keep their existing size, shape and colors, and remove project-only prefixes before passing a name. `PageHeader` supplies the matching list-page title and description; feature-specific metadata remains in its children.

UUID validation is shared by the application actions and project loader in `src/lib/validation.ts`. Authorization remains in the existing Server Actions and database functions.

`src/lib/project-display.ts` owns the shared recruitment label and open-position calculation. It uses the database's deadline flag and availability counts; it does not grant permission to submit or decide applications. `npm run test:shared` covers its status cases and UUID validation.

## Dropdowns

Use `Select` from `src/components/ui/field.tsx`. The shared `teamo-select` styles in `src/app/globals.css` provide a 48 px minimum control, rounded white picker, 44 px minimum option rows, peach selected state, checkmark, and a navy keyboard focus outline. Long labels wrap and long menus scroll within the viewport.

Keep the native `<select>` and `<option>` elements, labels, refs, form names, validation and change handlers. Supporting browsers use CSS `appearance: base-select`; other browsers retain their system picker. This follows [MDN's progressive enhancement pattern](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select). Do not add a second JavaScript dropdown implementation just for styling. Record browser checks and screenshots in the pull request.

## Project list actions

On narrow screens, project rows keep the avatar beside the title and details, with recruitment status grouped below the metadata. Actions stack at full width with a 48 px minimum height. Owners see a filled navy `Manage applications` action first, followed by an outlined `View Details` action; members see only `View Details`. Visual and keyboard order match. Wider screens place the same links beside the project details. Reuse `ButtonLink`, `Badge`, and `InitialsAvatar`; keep owner visibility and destinations in the feature.

## Explore components

Use `ProjectCover` for project images in cards and project details. When no image exists, `CoverFallback` reuses `InitialsAvatar` and selects a stable palette from the project ID. The `cover-1` through `cover-6` background/foreground pairs and the `slate` secondary-action color are shared tokens in `globals.css`; do not duplicate their color values in feature components.

Use `Pagination` for URL-based page navigation. It preserves supplied filters, marks the current page with `aria-current`, and displays unavailable previous/next controls without links. Keep pagination targets and the search-clear button at least 44×44 px even when their glyphs are smaller. Explore search, sorting and filters keep their state in the URL so page links can retain the current selection.

## Password and searchable inputs

`PasswordInput` (`src/components/ui/password-input.tsx`) masks the password with dots and briefly shows the most recently typed character for 1 second. Its eye button toggles the password between visible and hidden. The real value is sent through a hidden input with the field's `name`. On touch devices it uses the system password field, which already reveals the last character and keeps keyboards from learning the password.

`Combobox` (`src/components/ui/combobox.tsx`) is for long lists that need searching, such as departments and skills. Options can have a `group`; the search also matches the group name, and results are shown under group headings (for example, a department under its faculty). Use `Select` for short lists that do not need searching.

Forms that must keep their values after a failed Server Action keep the values in React state and submit through `onSubmit` with `startTransition(() => action(formData))` instead of `<form action>`, because React resets uncontrolled form fields after a form action.
