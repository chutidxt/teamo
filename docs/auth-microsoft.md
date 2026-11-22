# Microsoft sign-in

Teamo supports Microsoft sign-in alongside existing email/password authentication. Supabase owns sessions and account linking; Next.js starts Azure OAuth from a Server Action with the `email` scope and PKCE. `/auth/callback` exchanges the code and redirects to Home, which sends users to the appropriate onboarding step if their profile or skills are missing. Provider cancellation returns a safe login error without exposing provider details.

## Registered application

- Name: Teamo; account audience: KMUTT single tenant.
- Application (client) ID: `8dcdd890-8335-46e5-b7d9-e720cf09c8c8`.
- Directory (tenant) ID: `6f4432dc-20d2-441d-b1db-ac3380ba633d`.
- Web redirect URI in Entra: `https://yutcqhjqaqdkmumkgsek.supabase.co/auth/v1/callback`.
- ID token optional claims: `email`, `xms_edov`; access token optional claim: `xms_edov`.
- Hosted client credential expires **17 May 2027 at 17:02 UTC** (18 May at 00:02 Bangkok). Rotate before expiry and update Supabase. A superseded setup credential was revoked before provider configuration; only the replacement is used.

Credentials are held by Supabase and in private, Git-ignored `.env.microsoft` for local administrative setup. Never put the client secret into Next.js, Vercel public variables, source files, screenshots or logs. `.env.microsoft-manifest-backup.json` is the ignored pre-change manifest backup.

## Hosted configuration

`scripts/configure-microsoft-auth.mjs` reads administrative access from `.env.deploy` and Azure credentials from `.env.microsoft`. It targets only the registered Teamo app and hosted Supabase project. It changes only Azure provider fields, verifies the KMUTT hook and existing email settings remain unchanged, and prints no credentials.

```powershell
node scripts/configure-microsoft-auth.mjs --apply
node scripts/configure-microsoft-auth.mjs --check
```

The tenant URL is `https://login.microsoftonline.com/6f4432dc-20d2-441d-b1db-ac3380ba633d`. Tenant membership does not establish student status; the existing database signup hook still restricts email domains to `kmutt.ac.th` and `mail.kmutt.ac.th`. Do not disable the hook or allow unverified email sign-ins. Microsoft account linking remains Supabase's responsibility; do not manually merge users or create duplicate public profiles.

## Development and verification

The hosted provider is configured independently from local Supabase. The local stack does not automatically gain Microsoft credentials. Password login and local Mailpit continue working. A full local Microsoft round trip additionally needs an Azure-enabled local Supabase provider and a `localhost` Supabase callback registered in Entra; do not copy hosted settings over local configuration.

Run `npm run test:auth`, `npm run check`, `npm run build`, then start the built app with `npm run start -- --port 3017` against the unchanged local stack and run `npm run test:microsoft`. The Microsoft test proves Server Action redirects, `email` scope, PKCE verifier cookie, trusted callback and safe cancellation without following the provider redirect or creating accounts/mail. It does not grant university consent or prove a real Microsoft account can finish login. `npm run test:auth:flow` and `npm run test:auth:browser` exercise existing email/password flows and require Mailpit.

Production needs the updated Next.js code deployed as well as the hosted provider settings. After deployment, verify a real KMUTT login in the same browser from the production login page. If Microsoft displays an admin approval requirement for another account, university IT must approve the app; registration and provider configuration alone do not bypass that policy.

References: [Supabase Azure OAuth](https://supabase.com/docs/guides/auth/social-sign-in/auth-azure), [Microsoft app registration](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app).

## Branch verification — 19 November 2026

Work is on `feat/microsoft-sign-in`, created from `chutidxt/recheck-home-merge` as requested. No push, merge or production code deployment was performed. The hosted Azure provider configuration is already enabled; production needs the branch code deployed before the new button appears.

TypeScript check, production build, Auth unit checks, Microsoft HTTP/PKCE checks, password/contact input regressions, Home recommendations, Explore batching, project rules/editing, storage rules, hosted configuration checks and Applications integration all passed. Applications integration covered owner authorization, seat capacity, application/cancellation/decision states, accepted membership and private-data isolation, and removed its synthetic fixtures.

The standard Auth flow run correctly refused the Gmail-backed local stack before creating fixtures. To run the full email tests safely, the existing ignored `work/auth-merge-check` project (`teamo-auth-review`, API 56321, Mailpit 56324, web 3016) was started with current migrations/seed/templates. Temporary copies of the current Auth flow/browser scripts changed only stack names, ports and status workdir. Both passed without external mail. Browser coverage included signup/domain checks, retained form values, confirmation expiry/supersession/replay, cross-browser confirmation, scanner-safe GETs, unconfirmed login denial, recovery/password validation, old/new password behavior, profile/skill setup, logout/protected pages and layouts at 375/768/1280 pixels. Tests removed only their own synthetic fixtures. The Gmail-backed original stack/config was preserved.

Orca visual inspection also verified the new Microsoft button and safe cancellation message with no horizontal overflow at 390 pixels. A fresh reviewer reported no actionable defects.

A complete real KMUTT Microsoft sign-in also passed using this branch on a temporary localhost:3018 web server connected to the hosted Supabase project. Microsoft displayed the app's basic-profile/continued-access consent screen, consent succeeded, and Supabase returned through the PKCE callback to `/onboarding` ("Complete your profile"). Reload preserved that authenticated session. No admin approval screen appeared for this account. No profile fields were submitted and no real student account was created in a local database. Only the intended hosted Auth account/session was established. The temporary exact localhost callback was removed from hosted Auth settings immediately after testing; the original callbacks, email settings and Microsoft provider were preserved. The test web server was stopped. Production code is still unchanged until deployment.
