# Shared dropdown redesign

The browser-controlled option popup previously used the operating system's rectangular menu and blue selected row. The shared `Select` now opts into a rounded, white picker with peach selection, a checkmark, consistent spacing, and visible keyboard focus. Its native element and React props are unchanged.

All five existing consumers inherit the same styling: application position, Applicant Board position filter, onboarding department, skill, and skill level. No feature state, Server Action, RPC, schema, or dependency changes are included.

## Verification

- `npm run check`, `npm run build`, and `npm run test:applications` passed.
- Browser checks used disposable accounts in `teamo-local`; cleanup removed only those accounts and their project. Existing review fixtures were preserved.
- Position selection by keyboard submitted the expected position ID and introduction through the real Apply form; the resulting application was `PENDING`.
- Submitting an empty required position remained blocked by native validation and focused the select.
- Applicant Board filtering changed the visible applications and counts; the select retained keyboard focus. Escape closed the picker.
- Space, arrows, typeahead, End, and Enter worked in the browser. Skill and level selections were added and saved through the existing onboarding form.
- Department groups, disabled placeholder, scrolling, and a long selected department label were checked. Long selected text wrapped instead of overflowing.
- Applicant Board was checked at 375, 768, and 1280 px. Picker and trigger widths matched, option minimum height was 44 px, and there was no horizontal page overflow. Department and skill menus were also checked on the 375 px viewport.

## Browser support

Custom picker styling is progressive enhancement behind `@supports (appearance: base-select)`. These interactions and screenshots were verified in the Chromium-based in-app browser. Firefox and Safari were not exercised in this pass; browsers without support keep their native picker and the shared control styling. No JavaScript polyfill or animation is introduced.

## Screenshots

All names and projects in these screenshots are fictional, disposable QA data.

![Desktop Applicant Board with the selected position menu open](board-desktop.png)

![Mobile Applicant Board with the selected position menu open](board-mobile.png)
