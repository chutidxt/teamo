# Unsaved form warnings implementation plan

**Goal:** Warn before leaving every page with unsaved form input, using the existing confirmation modal.

**Architecture:** Reuse `useLeaveGuard` in login, application, profile editing and the applicant board. Existing project, signup and onboarding guards remain in place. Keep applicant feedback drafts at board level so filters cannot discard them and only one leave dialog owns the page.

**Scope:** Forms that create or edit data, including login credentials, confirmation/reset email requests and new passwords. Search/filter controls, detail expansion and immediate actions have no unsaved data. Internal navigation and keyboard reload use the modal; tab closing and browser-toolbar reload use native confirmation. Successful submissions must not prompt; failed submissions must retain protection.

- [x] Add guards to login and apply forms; track actual field values and retain protection during pending or failed actions. Server Action redirects after success bypass link-click interception.
- [x] Protect profile edits, contacts and image selection; compare current form values with a saved baseline, retain values after errors, and reset the baseline after saving.
- [x] Store rejection feedback in ApplicantBoard; retain drafts across filters and decision panels, warn before navigation, and clear only the submitted draft after a successful decision.
- [x] Run focused regression checks, `npm run check`, and `npm run build`. Verify clean/dirty/keep/discard navigation in the live login form; exercise authenticated forms if an authenticated session is available.

Validation after integrating current main: 12 UI tests, existing CI checks, TypeScript and production build passed. Live login modal verified: Keep editing preserves the email and Leave navigates to signup. Screenshot inspected. No authenticated browser session was available, so profile, apply and board behavior was verified through regression tests rather than live data changes. Newly integrated email and reset forms retain controlled values after errors; successful email delivery resets the dirty baseline.

**Follow-up (2026-11-19):** The team removed the guards from every `(auth)` page (log in, sign up, email request forms, reset password and both onboarding steps). See "Sign up and onboarding" in `docs/design-system.md`. The guards on project, apply, profile and applicant board forms are unchanged.

No schema, authorization or storage behavior changes. Do not save credentials or form snapshots to persistent storage. Preserve unrelated work in this checkout.
