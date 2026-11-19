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

## Buttons

`Button` and `ButtonLink` (`src/components/ui/button.tsx`) are the only styled text buttons; do not hand-write a `<button>` that repeats their classes. Variants: `primary` (one per section), `secondary` (navy), `outline`, `ghost`, `slate`, `danger`, `dangerOutline`, `neutralOutline`. Sizes: `md` (44 px minimum), `sm` (36 px; avoid it for anything a thumb must hit), `icon` (44 × 44 px square, for icon-only buttons; always give it an `aria-label`). `Button` is `type="button"` unless you pass `type="submit"`, so it never submits a form by accident. Buttons show a pointer cursor and `opacity-50` when disabled. The focus ring is orange, except on `primary` and `danger` where it is navy so it stays visible against the fill. A link cannot be `disabled`: pass `aria-disabled` to `ButtonLink` and it greys out, ignores clicks and leaves the Tab order. `SubmitButton` (`submit-button.tsx`) is a `Button type="submit"` for a plain `<form action={...}>`: it disables itself and sets `aria-busy` while the form is sending, and shows `pendingLabel` (use "…", not "...", e.g. "Logging out…"). Forms that use `useActionState` already know `pending` and set `disabled` themselves. Every control must be at least 44 × 44 px to touch. When a small chip or icon must look smaller (skill chips, the ✕ inside a chip, the toast close button, calendar quick picks), keep the look and add an invisible hit area with `relative after:absolute after:-inset-y-1 after:content-['']` (adjust the inset so the box reaches 44 px; a 1 px border counts inside it). Tabs, filter pills, the recruiting switch, the whole-row drawer buttons and the Microsoft sign-in button are deliberately custom.

## Shared application components

`FilterTabs` owns the filter button markup, counts, pressed state and focus styling. Each feature retains its own filtering and focus recovery; option refs point to the actual buttons. Wrapping and horizontal scrolling remain selectable to preserve the existing page layouts.

`InitialsAvatar` renders the shared monogram span. Callers keep their existing size, shape and colors, and remove project-only prefixes before passing a name. `PageHeader` supplies the matching list-page title and description; feature-specific metadata remains in its children.

UUID validation is shared by the application actions and project loader in `src/lib/validation.ts`. Authorization remains in the existing Server Actions and database functions.

`src/lib/project-display.ts` owns the shared recruitment label and open-position calculation. It uses the database's deadline flag and availability counts; it does not grant permission to submit or decide applications. `npm run test:project-rules` covers its status cases and UUID validation.

## Toast (short-lived feedback)

One pattern for every "it worked" or "that failed" message that disappears by itself: `ToastProvider` (mounted once in `src/app/layout.tsx`, so it covers both auth and main pages) draws a pill at the bottom center on phones and the top center under the navbar from `md` up. It floats over the page, so nothing moves when it appears or leaves. Success is a soft green pill (`success-soft` / `success-line` with a check), error is a soft red pill (`danger-soft` / `danger-line` with an alert icon); both have a hairline border and no shadow, navy text and a round close button. It leaves after 4 s (6 s for errors), waits while the pointer or keyboard focus is on it, closes with the button or Escape, never takes focus, and is announced politely by one live region. At most three show at once and the same message is not shown twice. With reduced motion it only fades.

Two ways to raise one, both with text from `@/lib/notice`:
- From a client component after an action that does not redirect: `const { show } = useToast(); show(MESSAGES.profileSaved)`.
- After a Server Action that redirects: `redirect(withNotice(href, "project-updated"))`. The provider reads `?notice=` on arrival, shows the toast and removes the parameter from the address bar. `/login?password=updated` is read the same way. A new redirect message needs one line in `NOTICES`.

Keep these inline instead of toasts because they are page state or validation, not passing feedback: field and form errors (`FormError`), load-failure cards, the ended-project note, "Check your email" after sign up, and result counts.

Create/Edit project form: required fields (name, type, description, team members) show their error as soon as you leave them, not only on Publish. Removing the cover image asks first in a `ConfirmModal`; the image is only removed when the form is saved. On the owner's own position row the "+ Skill" picker is replaced by a short note until the position has 2 or more openings, because skills describe the people being hired; lowering the openings back to 1 clears them.

## Dropdowns

Use `Select` from `src/components/ui/field.tsx`. The shared `teamo-select` styles in `src/app/globals.css` provide a 48 px minimum control, rounded white picker, 44 px minimum option rows, peach selected state, checkmark, and a navy keyboard focus outline. Long labels wrap and long menus scroll within the viewport.

Keep the native `<select>` and `<option>` elements, labels, refs, form names, validation and change handlers. Supporting browsers use CSS `appearance: base-select`; other browsers retain their system picker. This follows [MDN's progressive enhancement pattern](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select). Do not add a second JavaScript dropdown implementation just for styling. Record browser checks and screenshots in the pull request.

## Project list actions

On narrow screens, project rows keep the avatar beside the title and details, with recruitment status grouped below the metadata. Actions stack at full width with a 48 px minimum height. Owners see a filled navy `Manage project` action first, followed by an outlined `View Details` action; members see only `View Details`. Visual and keyboard order match. Wider screens place the same links beside the project details. Reuse `ButtonLink`, `Badge`, and `InitialsAvatar`; keep owner visibility and destinations in the feature.

## Explore components

Use `ProjectCover` for project images in cards and project details. When no image exists, `CoverFallback` reuses `InitialsAvatar` with the initials of the **project name** (so projects owned by the same person still look different) and selects a stable palette from the project ID. The small My Projects rows are the exception: they show the picture when there is one, otherwise the compact soft-peach monogram (`InitialsAvatar`, `text-sm`) instead of the large card fallback. The `cover-1` through `cover-6` background/foreground pairs and the `slate` secondary-action color are shared tokens in `globals.css`; do not duplicate their color values in feature components.

Use `Pagination` for URL-based page navigation. It preserves supplied filters, marks the current page with `aria-current`, and displays unavailable previous/next controls without links. Keep pagination targets and the search-clear button at least 44×44 px even when their glyphs are smaller. Explore search, sorting and filters keep their state in the URL so page links can retain the current selection.

## Create project components

`Field` takes `mark="required"` (red asterisk) or `mark="optional"` (muted "(optional)") and shows `error` under the control in `danger`; controls with `aria-invalid` get a red border. `ImageUpload` with `shape="cover"` shows a 16:9 box that opens the file picker on click, a "Change image" hover overlay once a picture is chosen, and a trash icon in the top-right corner to remove it; pass `crop` to open `ImageCropModal` first, which lets the user drag the picture behind a 16:9 frame. The empty cover box and its "Change image" hover overlay both show a small button styled like "View project" on Explore cards. `ConfirmModal` is the shared centered "are you sure?" modal (icon, title, one-line description, stacked buttons; `tone="danger"` for discarding or deleting, `tone="neutral"` otherwise; cancel is focused first, Escape and the backdrop dismiss, Tab stays inside). To guard leaving a form, call `useLeaveGuard({ dirty, href })` from `@/lib/use-leave-guard`, wire `requestLeave` to Cancel and render `dialog`: while `dirty` it also asks before any link click (navigation bar, back link), the browser Back button, and F5 / Ctrl-Cmd+R with our modal; the toolbar reload button and closing the tab can only use the browser's own "Leave site?" prompt. Call `releaseGuard()` before a navigation you start yourself (a successful submit, which should `redirect(url, RedirectType.replace)`) and `rearmGuard()` if it fails. `Combobox` (below) is the one searchable dropdown; `ComboboxPill` is its small "+ Skill" form, a dashed pill that turns into a search box when pressed and back into a pill after a choice. `DatePicker` takes `max` to disable later days (Apply by stops at the event date) and optional `value`/`onChange` to be controlled. It opens a calendar popover (upward when there is no room below) with tappable month and year headers that open month and year grids, and a visible Clear and Today footer; it submits `YYYY-MM-DD` through a hidden input; pass `today` from `bangkokToday()` so disabled days match the database deadline rule. `SeatStrip` reads "N of M members filled" with one bar segment per seat and becomes a red warning when openings exceed team members. On phones `PositionTable` shows each position as a card (name and trash, then Openings with a compact stepper, then skills); from `sm` up it is a table. It lists the owner's position first (its openings count the owner; no remove action), then each other position with a − n + stepper, recommended-skill chips, and a red trash button in the last column; the add row is a `Select` plus a primary button and is disabled when the team is full. Your position on the Create form uses `Combobox` with a hidden input carrying the value, and shows its error when you leave the field without choosing. In `DatePicker`, days that can't be picked show a tooltip on hover saying why (already passed, or after the event date), and a short note under the calendar repeats the event-date rule for touch screens. Event fields show for every project type except `Personal Project`; switching to it asks for confirmation when event fields are filled.

The create form can only be published when the positions fill every team member seat, Apply by is on or before the event date, and a location left as just "If we qualify:" is rejected. The form validates in the browser and again on the server with the same function (`src/lib/project-validation.ts`), shows each error under its field, and scrolls to the topmost one.

## Project form (Create and Edit)

`ProjectForm` in `src/components/projects/project-form.tsx` is the shared body of Create (`/projects/new`) and Edit (`/projects/[id]/edit`). Pass `action` (a Server Action), `mode="edit"` and `initial` (a `ProjectInitial`) to prefill it. Validation lives in `validateProject` and runs in the browser and in the action; Edit passes `savedEventDate` / `savedDeadline` so a date that is already in the past may stay as saved but cannot be picked again. The leave guard compares the form against its first state, so it only asks when something really changed. In Edit, positions that have any application cannot be removed (the table shows why), the openings stepper stops at the number of accepted people, the owner's own position is fixed, and an "Accepting applications" switch in the page header (the form takes a `heading` node and renders it beside the switch) maps to `OPEN`/`CLOSED`; below `lg` the switch is a full-width peach banner under the description that carries its own explanation, from `lg` up it is a pill beside the title with the hint under it; turning it off asks for confirmation in a neutral `ConfirmModal`. The switch shows the real state: an open project whose Apply by date has passed shows it off with a hint, and is saved as `CLOSED`; turning it on needs a new (or cleared) Apply by date, and picking a future date flips it on by itself. Saving calls the `update_project` RPC (see `docs/data-contract.md`); the page and action both only allow the owner, and the owner's position is read from the database, never from the form.

## Password and searchable inputs

`PasswordInput` (`src/components/ui/password-input.tsx`) uses a native password input so cursor edits, autofill and password managers work with the real value. Its eye button toggles the password between visible and hidden. New passwords follow the sign-up length limits; login accepts existing passwords without truncation.

`Combobox` (`src/components/ui/combobox.tsx`) is for long lists that need searching, such as departments and skills. Options can have a `group`; the search also matches the group name, and results are shown under group headings (for example, a department under its faculty). Any dropdown that needs typing to find an option uses it: the Explore filters Position and Skill (Project Type stays a `Select` because it has only a few options), positions and skills in the project form, departments and skills in profile forms. Filter bars pass `allLabel` (for example "All types", an option with an empty value that clears the choice), `searchGroups={false}` (search matches option names only, not headings such as "Recommended for you") and `clearOnType={false}` (typing to search does not drop the chosen value until a new one is picked). Positions and skills carry a `category` and are shown under category headings everywhere (project form, Explore filters, onboarding and profile skills), and the search also matches the category name, so typing "design" lists the whole Design & Media group. In the Skill filter the "Recommended for you" group stays first. Use `Select` for short lists that do not need searching, such as Sort and the apply form's position list.

Forms that must keep their values after a failed Server Action keep the values in React state and submit through `onSubmit` with `startTransition(() => action(formData))` instead of `<form action>`, because React resets uncontrolled form fields after a form action.

## Sign up and onboarding

The sign-up form and both onboarding steps use `useLeaveGuard` like the project form: once the user has typed something, link clicks, Back, F5 / Ctrl-Cmd+R ask with our modal, and the toolbar reload button or closing the tab shows the browser's own prompt. The onboarding forms call `releaseGuard()` before submitting and `rearmGuard()` when the action returns an error; their actions redirect with `RedirectType.replace`.

`OnboardingHeader` (`src/app/(auth)/onboarding/onboarding-header.tsx`) is the shared heading of both steps: a `brand` badge with the step, an orange progress bar, and the title with an orange left rule. The onboarding submit button is the one `primary` action on each step; selected skills are peach chips with a Light Orange border and navy text.

`ContactInfoInput` (`src/components/ui/contact-info-input.tsx`) edits contact info as rows of a channel name plus a username or link. Both are plain text inputs (no suggestion list). On phones each row is a bordered group with the channel and remove button on the first line and the username or link on its own full-width line; from `sm` up the three sit on one line. The rows are saved in `users.contact_info` as one `Channel: value` line each.

`SkillsInput` (`src/components/ui/skills-input.tsx`) is the shared skill picker of onboarding step 2 and the My Account edit form: a searchable Skill `Combobox`, a Level `Select`, a `secondary` Add button, and the chosen skills as peach chips with a ✕. It submits one hidden `skill:<skill_id>` input per skill; read them on the server with `readSkills()` from `@/lib/skill-form-data`. `keepOne` disables the ✕ on the last remaining chip and explains why; `sublabels` shrinks the Skill/Level labels when a "Skills" heading already sits above; `onDraftChange` reports a half-filled picker for leave guards.

## My Account

`/account` is one page with two modes (`src/app/(main)/account/account-profile.tsx`); there is no `/account/edit` route. It opens read-only: the same fields in the same order as the edit form (photo, first and last name, student ID, department, bio, skills, contact info), each value in a `gray-bg` box the size of an input, inside a `<dl>`. `Edit profile` on the right of the heading is the page's one `primary` action; pressing it swaps the card for `EditProfileForm` and the button for `Save changes` (`primary`) with a `ghost` Cancel beside it. Saving returns to the read-only mode with a "Profile saved." status. Cancel asks with a `danger` `ConfirmModal` only when something changed. While there are unsaved edits the page also uses `useLeaveGuard` like sign up and the project form: link clicks, Back and F5 / Ctrl-Cmd+R ask with the same "Discard changes?" modal (Discard / Keep editing), and the toolbar reload button or closing the tab shows the browser's own prompt. The guard lives in `AccountProfile`, not the form, so one guard serves every edit session; the form reports its state through `onDirtyChange`, and nothing is asked once the edits are saved, discarded or typed back to the saved values. Focus moves to the form when editing starts and back to `Edit profile` when it ends.

In the edit form, first name, last name, student ID (disabled, cannot be changed), department and skills carry the required mark. Names follow the sign-up rules (`nameError`, letters only), the department is the searchable `Combobox` from sign-up, and skills use `SkillsInput` with `keepOne`: a profile always keeps at least one skill. `updateProfile` (`account/actions.ts`) checks all of this again, saves the `users` row, then calls `set_my_skills` only when the skills changed; `npm run test:account` covers it. `Log out` is an `outline` button in its own card at the bottom of the page, under the signed-in email. The navigation bar's My Account link has a `soft-peach` background while this page is open.

The profile photo in the edit form is `ImageUpload` with `shape="circle"` and `crop`. The 112 px circle opens the file picker when clicked, like the outline "Choose image" / "Change image" button beside it; it is dashed with "Add photo" while empty and shows a navy "Change" overlay on hover or focus. The remove action is the same 44 px white trash button as the cover image, on the circle's top-right; there is no "Remove image" text button. Choosing a file opens `ImageCropModal` with `aspect={1}` and `round`: the saved file is still a square, the circle is only an aiming guide. `ImageUpload` calls `onChange(changed)` so a leave guard can tell when the photo is back to how it started (a new photo that was then removed, with no saved photo, is not a change).

`ImageCropModal` (cover and profile photo) moves focus to the picture frame when it opens and returns it on close, keeps Tab inside the dialog, closes on Escape, and moves the picture with the arrow keys (Shift for bigger steps). It only pans; there is no zoom. Clicking the backdrop does nothing, so the page behind cannot be reached while it is open.
## Manage Project (`/projects/[id]/manage`)

One owner-only page replaces the old Applicant Board. Order: back link, summary card, "Accepting applications" switch, tabs, "End this project" card.

- **Summary card**: the project type tag in its quiet form (`TypeTag quiet`: gray pill, regular weight; the bold orange-bordered tag stays on Explore, where applicants compare types) and a recruitment badge, title, description clamped to 2 lines, then a meta list (Owner, Team `n / max`, Event date only when set, Application valid until). `View project` (eye icon) and `Edit project` (pencil icon) sit at the right from `lg` up; below that they sit under the text, equal width on phones.
- **Switch** (`recruiting-switch.tsx`): same rules and copy as the Edit page switch, shared through `getRecruitingSwitchState` in `src/lib/project-display.ts`. Turning it off asks in a neutral `ConfirmModal`; turning it on with a full team or a passed date explains and links to Edit project. The row shows "Open" / "Closed" text beside the switch. It saves through `set_project_status`. Completed/cancelled projects show a read-only note instead.
- **Tabs** (`manage-tabs.tsx`, `?tab=applicants|team`, ARIA tabs with arrow keys): only Applicants carries a badge (an orange "N pending" for applications waiting for a decision (only the number, in a smaller pill, below `lg`)). Team members has no count; its panel is a two-column layout from `lg` up: the member list on the left (owner first) and a narrow, sticky team summary box on the right (`team-summary.tsx`: "3 of 6 members", then open seats as one plain row per position with a separate "1 seat" pill, or "Team is complete"). Below `lg` the summary sits above the list. Each member except the owner is a button ("View profile ›") that opens the same profile drawer as applicants, with a status line instead of decision buttons. Open seats per position are also visible on each position header in the Applicants tab.
- **Applicants tab**: pill filters `Pending N / Accepted N / Rejected N / All` on one line at every width (smaller pills below `sm`; Pending first, an ended project starts on All) with one line under them that explains the selected status (hidden when Pending is empty, because the empty state already says nobody is waiting). Applicants are grouped by position, and positions with nobody in the selected status are hidden. Positions that still need people come first (most missing first) and show a peach "Needs N more" pill (hidden on an ended project, which shows plain "x of y filled"), with "x of y filled" in the line under the name only when the position has more than one seat (the line also lists the recommended skills and is omitted when there is nothing to say); full positions go last. A full position shows only a gray `Full` badge, plus one notice under its header ("This position is full. You can still reject pending applications.") when it still has pending applicants; otherwise it shows seat segments and "x of y filled". Pending applicants get the full card; accepted, rejected and withdrawn ones are compact rows (open one to see a rejection reason); each reviewed row ends with a gray `›` after its status badge (navy on hover) so it reads as tappable on touch screens.
- **Applicant card**: the header row (avatar, name, department · applied date, "View profile ›") is a single button that opens the profile drawer. Under it the applicant's message sits in a quote block labelled "Introduction", clamped to 2 lines. The footer shows the skill match on the left ("x/y matching skills", the matched skills as green chips, then a gray "· N other skills") and `Reject | Accept` on the right (Reject is a neutral outline button with a gray border that turns light red on hover; Accept is the primary orange button) (stacked, equal-width on phones). Reject opens an inline reason form; the reason is required and the applicant sees it. When the position is full only Reject is shown (no Accept button).
- **Profile drawer** (`applicant-profile-panel.tsx`): a side panel from `sm` up, a bottom sheet on phones (a grab handle sits on top, and pulling the header down dismisses it; the close button and Escape also work). Order: header (avatar, name, department), a one-line strip "{position} · Applied {date}" (year only when it is not this year; the word "Applied" is dropped on phones; only the position name truncates, never the date or the status badge) with the status badge, the Introduction in a peach card ("written for this project", the only part written for this project), Skills (the applicant's skills that the position recommends as green chips with their level, then "Other skills" as neutral chips; the match count lives on the applicant card), About (the profile bio), Contact (owner only, one row per channel with a bordered copy icon button), and the owner's rejection reason when there is one. A sticky bar at the bottom holds `Reject | Accept` for pending applicants (same inline confirmation as the card; only Reject is shown, with a note, when the position is full) and turns into a status line after a decision.
- **Text on tinted backgrounds**: `text-gray-text` (#64748B) is 4.76:1 on white but only about 4.4:1 on `gray-bg` and `soft-peach`, below the 4.5:1 minimum. On those two backgrounds the manage page uses `text-slate` (#4B5563) instead (End card description, full-position notice, open-seat pills, switch hint, drawer strip, the Accept/Reject confirm form). Check new text on these backgrounds the same way.
- **Project page navigation**: every link into `/projects/[id]` carries `?from=explore|my-projects|applications|manage` (see `src/lib/project-origin.ts`; any other value is ignored). The back link goes to that place ("← Explore", "← My Projects", "← My Applications", "← Manage project"); without a valid `from` it goes to My Projects for the owner and Explore for everyone else. A header button that leads to the same place as the back link is hidden (Manage project when coming from Manage, View applications when coming from My Applications, View My Projects when coming from My Projects). Edit and Apply keep the chain: the project page links to them with its own `from`, Manage links to Edit with `from=manage`. Edit's back link goes to Manage ("← Manage project") when `from=manage`, otherwise to the project page with the same `from` ("← Back to project"), and saving returns to the same place. Apply's "Back to Project" returns to the project page with the same `from`.
- **Confirmations**: decisions on one applicant (Accept, Reject) confirm inline in the card or drawer, because the owner repeats them; project-level actions (close applications, mark as completed, cancel project) confirm in a `ConfirmModal`. The way back is always "Go back" (inline forms and End project) or a plain description of what stays as is ("Keep open"); the word "Cancel" is reserved for the Cancel project action.
- **Project status badge** (`ProjectStatusBadge` in `src/components/projects/status-badge.tsx`, fed by `kind` from `getProjectRecruitment`; used on the manage page, the project page and My Projects): Recruiting is a green tint; All positions filled is a green outline with a people icon; Recruitment closed is gray; Completed is solid navy with a check; Cancelled is a red tint with a ban icon. Every state except Recruiting and Closed carries an icon, so color is never the only cue.
- **Ended project** (Completed/Cancelled): one tinted note under the summary card (`ended-notice.tsx`: green with a check for Completed, red with a ban icon for Cancelled, navy text, bold first sentence; "Its status and decisions are locked; applications below are for reference."). There is no switch and no End card, and the Applicants tab starts on All.
- **End this project**: a calm gray card with a gray border; buttons are stacked full width on phones and right-aligned from `sm` up, like the decision buttons; `Mark as completed` (solid navy) and `Cancel project` (red outline, the `dangerOutline` button variant), each behind a `ConfirmModal` that states how many pending applications will be rejected. Locked once the project is final.
