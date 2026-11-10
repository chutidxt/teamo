# TEAMO UI preview

A separate design playground on `feat/site-ui-redesign`. This is a visual proposal, not a production feature implementation.

## Run

From the worktree root, using the repository's Node/npm versions:

```sh
npm ci
npm --prefix ui-preview run dev
```

Open http://localhost:3001. The existing application can continue running on port 3000.
No environment file, Docker command, database migration, account or Supabase connection is needed.
Dependencies come from the root lockfile; the preview introduces no new dependencies.

## Scope and isolation

- All design code and fixtures live in `ui-preview/`.
- Production `src/`, Supabase migrations, Auth, RLS, Server Actions and RPCs are unchanged.
- The root TypeScript configuration excludes this separate app. Its strict TypeScript check runs independently.
- Root `.gitignore` excludes the preview's generated Next.js output and generated agent instructions.
- Buttons that submit, accept, reject, cancel or save only update temporary React state or show a preview message. No database writes, emails or credential storage occur.
- State resets on page navigation/reload. Use fictional input only. This playground does not reproduce database capacity/authorization rules and must not replace them during implementation.
- Fictional presentation examples extend `docs/mock-data.json`; example slugs are never sent to a database.
- Existing production primitives (`Button`, `ButtonLink`, `Field`, `Input`, `Textarea`, `Select`) and the existing SVG logo are reused. Preview typography, surfaces, layout and semantic tokens are scoped to this app. No production component is rewritten.

## Design direction

Warm editorial layouts, original TEAMO orange and navy, generous whitespace, peach/sage/lavender surfaces, and restrained line illustrations. Inter typography and consistent navigation connect the screens. All product text is English.

`ui-ux-pro-max` informed the minimal grid, responsive structure, visible labels, focus indicators and reduced-motion support. Its first automated recommendation was unrelated cyberpunk styling and was rejected; a narrower education/minimal query returned a relevant minimal layout. Existing TEAMO identity takes precedence over the dataset's suggested purple palette. `ponytail` guided reuse of existing components, native controls and dependency-free preview actions.

## Screens

Use **Preview tools → Jump to a screen** from any page:

- Home and Explore (search, type and position filters).
- Project details, Create project, Edit project and Apply.
- My projects (Owned/Joined), My applications and Applicant board.
- My account, Edit profile and privacy-limited public profile.
- Login, Sign up, Forgot password, Reset password, Profile setup and Skills setup.
- Not-found design.

Preview tools also provides Loading/Empty/Error states for the main pages. Auth forms use native validation and preview-only submission feedback. Application details use a native dialog with keyboard dismissal. Mobile navigation preserves space below the page for its fixed bar.

## Verification

```sh
npm --prefix ui-preview run check
npm --prefix ui-preview run build
npm run check
npm run test:shared
npm run build
```

Production compilation needs the public Supabase environment values described in the repository docs; CI uses nonfunctional build placeholders. The preview itself needs none.

Browser checks on 10 November 2026 covered all 19 screens at 375/768/1280 px (57 route/viewport combinations) with no horizontal overflow after fixing the form grid and control sizing. Search empty results and mock Accept/Reject/Cancel transitions were exercised separately. The preview does not provide a production end-to-end test.

Review and iterate here first. Move approved screens into production one feature PR at a time, preserving the real Auth/RLS/RPC flow and testing each integration. Do not merge this playground as a replacement for the production app.
