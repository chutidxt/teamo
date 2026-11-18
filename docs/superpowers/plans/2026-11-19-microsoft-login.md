# Microsoft Login Implementation Plan

> **For agentic workers:** Execute inline using executing-plans. Preserve existing work.

**Goal:** Enable KMUTT Microsoft sign-in alongside existing password authentication.

**Architecture:** Supabase Azure OAuth with PKCE through the existing server client and callback. Microsoft client credentials remain in Supabase and a private ignored local file.

**Tech Stack:** Next.js 16, React, Supabase Auth, Microsoft Entra ID. No new dependencies.

**Spec:** User authorized the next steps after registering Teamo: create credentials, connect Supabase, add login button. Keep existing email login and database domain hook.

## Global Constraints

- English UI, shared UI components, safe errors through lib/errors.
- Keep the 10 public tables, RLS and signup domain hook unchanged.
- Preserve pre-existing login-form.tsx changes. Never print secrets or commit credentials.
- No deployment or push without existing authorization.

## Review Focus

- OAuth cancellation/provider failures display safe errors.
- PKCE verifier cookie reaches the callback; redirect stays on the trusted app origin.
- KMUTT tenant restriction does not replace the database email allowlist.
- Existing password login and reset links still work.
- Provider configuration alone does not prove successful real-account login.

### Task 1: Provider and sign-in flow

**Files:** login/actions.ts, login/page.tsx, new login/microsoft-login-form.tsx, docs/auth-microsoft.md, scripts/test-auth.mjs.

**Interfaces:** logInWithMicrosoft returns FormState on failure; successful initiation redirects to Supabase Azure authorization URL. Existing /auth/callback exchanges the PKCE code and sends users to onboarding.

- [x] Create a private Entra client credential and configure verified email claims.
- [x] Configure only Azure provider settings on the existing hosted Supabase project and read back nonsecret settings.
- [x] Add server action and independent Microsoft login form, preserving existing password form.
- [x] Verify safe errors and run npm run test:auth, npm run check, npm run build.
- [x] Verify rendered login/cancellation UI, real HTTP provider redirect/PKCE cookie, and real KMUTT consent/login/session persistence through a temporary local frontend connected to hosted Supabase. Temporary callback removed afterwards.

### User follow-up: new branch and full regression testing

- [x] Create `feat/microsoft-sign-in` from the current branch; keep the work local without deployment.
- [x] Run every existing package test suite and the standalone input regressions. Auth email suites run on the isolated Mailpit stack rather than the original Gmail-backed stack.
- [x] Obtain an independent code review; no actionable defects found.
- [x] Restore the normal local build after isolated verification and record results.
- [x] Commit scoped work on the new branch.
