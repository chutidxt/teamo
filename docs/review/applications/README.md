# Applications UI review evidence

Captured from the local application on 9 November 2026 (Bangkok time), using synthetic accounts and projects only. Desktop captures use 1280 × 900; mobile captures use 375 × 812. These fixtures were removed after verification. The screenshots contain no real student data.

- Applicant Board: [desktop](applicant-board-desktop.jpg), [mobile](applicant-board-mobile.jpg).
- Project Details: [desktop](project-details-desktop.jpg), [mobile](project-details-mobile.jpg).
- My Projects: [desktop](my-projects-desktop.jpg), [mobile](my-projects-mobile.jpg).

## Review order

1. [PR #20](https://github.com/chutidxt/teamo/pull/20), `codex/applications-restart` → `main`: existing application flow and My Applications.
2. [PR #21](https://github.com/chutidxt/teamo/pull/21), `codex/applicant-board-ui`: English applicant list, filters and decisions.
3. [PR #22](https://github.com/chutidxt/teamo/pull/22), `codex/project-details-ui`: project overview, positions, public team roster and English Apply form.
4. [PR #23](https://github.com/chutidxt/teamo/pull/23), `codex/my-projects-ui`: owned/joined project directory.
5. [PR #24](https://github.com/chutidxt/teamo/pull/24), `codex/application-flow-check`: repeatable local integration check and this review evidence.
6. [PR #25](https://github.com/chutidxt/teamo/pull/25), `codex/application-review-fixes`: keyboard focus recovery when cancellation removes a Pending application.

Each later review initially compares against the preceding branch so its diff contains only its own changes. Merge in this order. After the preceding PR reaches `main`, retarget the next PR to `main`, sync it with `main` if needed, and confirm the diff is still scoped before merging. Merging a child PR into its initial branch target would instead add its changes to the parent branch.

## Verification

`npm run check`, `npm run build`, and `npm run test:applications` passed on the complete stack. The browser flow also passed: Apply form → Pending application → owner acceptance → Joined project and accepted team roster. Filters, empty states, owner-only controls and layouts at 375, 768 and 1280 px were checked during implementation.

The automated check uses RPC calls and server-rendered pages; it does not automate browser interactions. See [the integration check guide](../../testing-applications.md) for prerequisites and repeatable commands.

During final review, cancellation in the Pending filter was found to leave focus on the page body. The fix was verified in the browser: focus now returns to Pending, while cancellation under All keeps focus on the row's View Details control. [Keyboard focus evidence](cancellation-focus.jpg) uses synthetic local data.

## Shared component refactor

The active application branches now reuse `FilterTabs`, `InitialsAvatar`, and `PageHeader`, along with shared UUID validation, English application formatting and project recruitment display logic. Each feature keeps its own data filtering, authorization and focus recovery. No dependency or database contract changed.

Every updated application branch passed TypeScript and production build checks. The complete stack also passed `test:shared`, `test:applications`, and browser cancellation/reapplication, Accept/Reject, capacity and focus checks. My Applications, Applicant Board, Project Details and My Projects were compared against the pre-refactor build using the same synthetic data: visible text and heading/button/avatar geometry matched at 375, 768 and 1280 px.

Changes were propagated through the existing branch stack using normal merges. The independent CI branch contains no repeated feature code requiring this extraction and remains unchanged.
