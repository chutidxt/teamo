# Teamo Microsoft sign-in

Updated: 19 November 2026, Asia/Bangkok. Root: `C:/Users/Chutidet/orca/workspaces/teamo/plankton`.

- Branch: `feat/microsoft-sign-in`, created from `chutidxt/recheck-home-merge`. User requested a new branch and full system testing instead of deployment. No push, merge or code deployment performed.
- Implemented Supabase Azure PKCE Server Action and independent Microsoft login form, preserving email/password login and pre-existing login-form.tsx link placement changes. Existing callback/onboarding and database KMUTT domain hook remain in use.
- Hosted Azure provider is already enabled for KMUTT. Credentials are private and ignored; see `docs/auth-microsoft.md` for nonsecret app/tenant IDs, rotation date and setup commands. Never print credential contents; use private setup scripts/parsing only. An exposed initial setup credential was revoked; only its replacement is configured.
- All package test suites plus input regressions passed. Full email flow/browser suites ran on isolated Mailpit stack using temporary script copies with only ports/stack/status-workdir adapted. Original Gmail-backed local stack was preserved. Isolated stack and test servers stopped; normal local production build restored.
- Real KMUTT Microsoft consent/login passed through temporary localhost frontend + hosted Supabase, landed at onboarding, and persisted after reload. No profile fields submitted or real local DB account created. Temporary hosted callback removed and original settings verified. Account-specific future admin policies may differ.
- Independent review found no actionable defects. Detailed verification: `docs/auth-microsoft.md`. Plan: `docs/superpowers/plans/2026-11-19-microsoft-login.md`.
- Implementation and verification are saved on this branch. Production code deployment is intentionally pending user instruction; after deployment, verify the production origin round trip.
