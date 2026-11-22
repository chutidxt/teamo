# Applications integration check

Start the existing `teamo-local` Supabase stack with Docker Desktop running, then run from the repository root:

```sh
npm run check
npm run test:project-rules
npm run test:home
npm run build
npm run test:applications
```

`test:project-rules` checks UUID input validation, the shared project recruitment states, and the project form rules (such as reopening a project needing current dates) without a database. The application integration check uses the installed dependencies and a temporary production Next.js server on `127.0.0.1:3012`. That port must be free. It reads local credentials from the Supabase CLI internally; do not copy keys into the script or share them.

It creates three synthetic accounts and one project in the local stack. The applicant completes onboarding with a skill different from the position's preferred skill. Cleanup removes only IDs created by this run, including after a failed assertion. Existing demo accounts and projects are preserved. It does not reset, migrate, or connect to a cloud database.

Coverage includes:

- Login redirects and empty project lists.
- Applying without preferred skills, blocking duplicate active applications, cancellation and reapplication history.
- Owner-only decisions, full positions, and required rejection feedback.
- Accepted applicants appearing in My Projects and the team roster.
- Excluding pending and rejected applicants from membership and keeping private profile fields out of the public roster.

This is an RPC and server-rendered page check. Browser interactions and Server Actions are checked separately by submitting the Apply form, accepting through Applicant Board, and confirming the applicant's Joined list. It does not replace browser testing.

When changing this flow, also check cancellation and rejection in the browser, and inspect the pages at 375, 768 and 1280 px.

For cancellation focus regression testing: filter My Applications to Pending, open Show details, and confirm cancellation. The row should leave Pending, the Cancelled count should increase, and keyboard focus should return to the Pending filter. Under All, focus should return to the cancelled row's View Details button. The cancelled application must remain in history.

## Manage Project browser test

`scripts/test-manage-project-ui.mjs` drives the owner-only page `/projects/[id]/manage` in a real Chrome at 375, 768 and 1280 px with synthetic accounts and one synthetic project (removed afterwards).

```bash
npm run build && npm run test:manage-ui
```

Needs: local Supabase running (`npm run db:start`), Google Chrome installed (driven through the `playwright` dev dependency, no browser download), a free port 3013, and a build newer than your last edit under `src/` (the script stops with a message when the build is stale).

It checks content and permissions (header card, tab badge, Open/Closed switch, filters, skill lines, non-owners and guests), layout (no sideways scroll, badge wording per width, End project buttons stacked on phones and right-aligned from 640 px, Team tab layout, bottom-sheet drawer), and behaviour (drawer, Accept, required-reason Reject, full-position notice, reviewed rows, Team tab, switch, End project confirmations, cancelling the project). It prints one PASS or FAIL line per scenario and exits with a non-zero code if any failed.

## Recruiting rules browser test

`scripts/test-recruiting-rules.mjs` checks that the Apply by date and open seats decide whether a project is recruiting, the same way on Explore and in the database. It uses two synthetic accounts and three synthetic projects (removed afterwards): one open with no Apply by date, one past its Apply by date, and one with every seat filled.

```bash
npm run build && npm run test:recruiting-rules
```

Needs: the same as the Manage Project test, with a free port 3017.

It checks that Explore lists only the open project by default; that with "Show closed projects" ticked the open project comes first and the other two carry a Closed badge; that a project with no Apply by date stays listed and accepts applications; and that the database refuses an application after the Apply by date with `DEADLINE_PASSED`. It prints one PASS or FAIL line per scenario and exits with a non-zero code if any failed. The event date rules (an event needs an Apply by date on or before it) are covered by `npm run test:project-lifecycle` for the database trigger and `npm run test:project-rules` for form validation.

## Button layout browser test

`scripts/test-button-layout.mjs` checks the button rule in `docs/design-system.md` in a real Chrome at 375, 768 and 1280 px with two synthetic accounts and two synthetic projects (removed afterwards).

```bash
npm run build && npm run test:button-layout
```

Needs: the same as the Manage Project test, with a free port 3018.

For My Projects, the project page (owner and applicant), the Apply form, the Create project form, Manage (End project, Reject and Accept, the confirm modal), My Applications (expanded) and the auth pages it checks that the secondary action comes first and the stronger one last (a row on wider screens, stacked on phones), that rows are right-aligned from 768 px, that the form has one orange button, that the auth submit buttons are orange, that every button is at least 44 px tall, and that no page scrolls sideways. It prints one PASS or FAIL line per scenario and exits with a non-zero code if any failed.

## Form error browser test

`scripts/test-form-errors.mjs` checks the form rule in `docs/design-system.md` in a real Chrome at 375 and 1280 px with two synthetic accounts and one synthetic project (removed afterwards).

```bash
npm run build && npm run test:form-errors
```

Needs: the same as the apply form test, with a free port 3019.

It submits Log in, Sign up and Forgot password empty, then checks that each error shows under its field with no browser bubble and goes away once the field is fixed. It also checks the Apply form's Position error and that leaving Project type empty on Create project shows its error at once. It also types into an event field on Create project, switches the type to Personal Project, and checks that the confirm opens, that Keep editing leaves the text, that Remove details removes the fields, and that the page raises no errors (a past regression made the page freeze here).

## Project page check

`scripts/test-project-detail.mjs` checks the project page in a real Chrome with two synthetic accounts and twelve synthetic projects (removed afterwards).

```bash
npm run build && npm run test:project-detail
```

Needs: the same as the form error test, with a free port 3032.

For twelve event data shapes (full, name and date only, date only, location and link only, description only, prize only, organizer only, nothing, very long text, name with organizer and prize, name with description, and a Personal Project) it checks whether the event section shows, that its heading and link use the project type word ("Hackathon details", "Competition page"), the order of the facts (Apply by, the event date, Open seats, Team size), that the event name moves to the header when the section is hidden, and the layout rule (stacked grid only with a name line, one line otherwise). At 375 (two heights), 768 and 1280 px it checks that the page does not scroll sideways, that the one-line facts line their values up in one column below 1024 px, and that the event name takes the full width on phones. One more scenario creates a Hackathon through the Create form, picks the event date and Apply by in the date picker, and checks both on the project page.
