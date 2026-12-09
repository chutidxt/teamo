# Authentication email and testing

## Primary implementation

The single Auth implementation continues the complete signup/recovery flows from commit `349db47` and incorporates the clean-URL/HttpOnly confirmation handoff and local-only fixture safeguards from `feat/email-verification`. It is consolidated with the login/onboarding improvements from PR #46 in `chutidxt/prepare-login-upgrade`. The older email-verification branch is retained as a reference and must not be merged independently into this implementation.

Resend Custom SMTP was selected on 13 November 2026 as the planned domain-based provider. The hosted demo subsequently used Gmail Custom SMTP on 14 November; see [the deployed configuration](deployment.md). The Resend steps below remain an alternative setup, not a prerequisite for the existing demo.

### What the owner needs to prepare

1. A Resend account, including any account verification/terms required by the service.
2. A domain the team controls, and access to its DNS settings. If the team has no domain, choose one and arrange registration; do not use `kmutt.ac.th` as the sender domain without university authorization. The university address is the recipient, not the project's sender identity.
3. Add the sending domain/subdomain to Resend and publish its displayed DNS records until verified. Choose a sender such as `noreply@<your-domain>` and create a sending API key. Keep the key in a local secret/environment or Supabase SMTP settings; never put it in chat or git.
4. An owned KMUTT Outlook account to perform the final real-delivery signup/recovery check. Local Mailpit tests do not prove external delivery.
5. For an online launch, decide the hosted app/Supabase project and exact HTTPS URL. These choices are not needed for the local trial.

SMTP configuration, DNS values and callbacks can be checked together once the account/domain exist. Domain registration and account-specific approvals are owner actions, not completed by this code change.

Teamo keeps Supabase email/password Auth. Resend is the SMTP delivery service; no Nodemailer, Google Cloud project, OAuth credentials, custom verification database, or service-role key is needed in the web app. The database Auth hook remains the only university-domain allowlist.

## Current readiness

The hosted demo has Gmail SMTP configured; actual receipt and click-through in a KMUTT Outlook mailbox remain unverified. Local automated flows require Mailpit and refuse a stack using external SMTP. Never use real student data in the local stack.

## Local test

Run commands from this checkout. Keep other checkouts from changing the shared teamo-local configuration at the same time.

1. Install dependencies with npm ci. Copy .env.example to .env.local; fill the local publishable key from npm run db:status. APP_URL must match your browser origin, normally http://localhost:3000.
2. Run npm run db:start. If the existing stack is running with old email templates, use npm run db:stop then npm run db:start. This preserves local data; do not reset the database. Existing migrations must already be applied, otherwise run npm run db:migrate after checking the team's local workflow.
3. Run npm run dev and open http://localhost:3000. Local emails appear at http://127.0.0.1:55324 and do not leave the machine.
4. Use a unique fictional address such as auth-demo-<unique-number>@mail.kmutt.ac.th. This only tests the domain rule, not real student enrollment. Create a Teamo password unrelated to any university password.

## Flows to verify

- Sign up with a permitted university domain. Expect a neutral check-email message. Try logging in before confirmation: access must be denied.
- Open the confirmation link with JavaScript disabled to simulate an email scanner. The page should offer Continue. Reload without pressing it to verify that a GET leaves the token usable.
- Open the same link in a browser with JavaScript enabled. The page should confirm automatically and lead to profile onboarding, then skills, then the app. With JavaScript disabled, pressing Continue submits the confirmation manually.
- Open the link in a different browser: token-hash templates do not depend on the original browser's PKCE verifier.
- Reuse a consumed link or open a malformed/expired link: show the link-unavailable page with actions to resend or reset.
- Request a new confirmation at /verify-email. Check the newest email after the server's cooldown. Existing, missing, or confirmed accounts must not be identified by the success message.
- Complete profile and skills; log out from My Account. Open a protected URL: return to login. Log in with the confirmed account and correct password. Wrong credentials must fail.
- Request a reset at /forgot-password. Open the newest recovery link. It should proceed automatically to the reset form with JavaScript enabled. Submit matching new passwords. Signup and reset share the 8–64 character policy in `src/lib/password.ts`. Short, overlong, mismatched and unchanged passwords must fail safely. On success return to login with a confirmation message.
- Old password must fail, new password must work. Logged-out direct visits to /reset-password must ask for a new link; direct calls to the action must also require a verified session. An already authenticated user may change their own password here.
- Submit a valid-looking address without an account for reset/resend: show the same neutral success wording. Rapid requests must show a safe rate-limit message when the provider rejects them.
- Verify the database hook rejects non-KMUTT signup domains. Do not create a second frontend list.
- Test at 375, 768 and 1280 px; use keyboard navigation and password-manager paste. Pending buttons must disable while submitting; feedback uses alert/status regions.

## Resend and Outlook setup (after obtaining a domain)

1. Register a domain the team controls. Create a Resend account, add a sending domain or subdomain and publish the required SPF/DKIM DNS records. Add DMARC according to the provider's guidance. Wait for verification. No paid mailbox is needed just to send.
2. Create a Resend sending API key. Keep it private, outside git and browser variables.
3. In the intended Supabase development project's Authentication > Email > SMTP Settings enable custom SMTP: host smtp.resend.com, port 465, user resend, password the Resend API key. Set sender Teamo and an address on the verified domain. This is a Supabase setting, not a Next.js environment variable.
4. Keep email provider and Confirm Email enabled. Keep Send Email Hook disabled, so SMTP is used. The remote project needs the existing migrations, reference data and Before User Created domain hook before product testing. Do not deploy or reset a database as part of email configuration.
5. Set Supabase Site URL and the web server APP_URL to the same exact HTTPS app origin. Add exact redirect URLs /auth/callback and /auth/callback?next=/reset-password for that origin. Use a separate development origin/project for tests. Do not use localhost Site URL for a remotely shared preview.
6. Copy supabase/templates/confirmation.html into Confirm signup and supabase/templates/recovery.html into Reset password in Supabase email templates. Their links use SiteURL, TokenHash and fixed signup/recovery types. These links land on /auth/confirm; the token is consumed only by a POST, which the browser sends automatically with JavaScript while the page shows "Confirming…" (a Continue button appears only without JavaScript or if the POST takes over 8 seconds). Scanners that only open links, without running JavaScript, do not consume it. Do not replace them with ConfirmationURL if cross-browser confirmation and scanner protection are required.
7. Disable link/open tracking for Auth messages in the delivery provider. Set Auth send limits suitable for the provider quota and test audience. Consider CAPTCHA before a public release to limit signup/reset abuse.
8. Repeat every flow with an owned KMUTT Outlook account. Verify Inbox/Junk, sender identity, Resend delivery events, resend, reused/expired links, reset and login. Accepted by the mail provider does not guarantee Inbox delivery.

To test Resend against local Supabase instead, use the commented SMTP block in supabase/config.toml with RESEND_API_KEY in your shell environment and a verified sender address. Restart only teamo-local after preserving current local work. This sends real mail; use only addresses whose owners agreed to test. Restore Mailpit configuration afterwards. A localhost email link only works on the computer hosting the app; use a reachable HTTPS development app to test other devices.

## Security and compatibility

Email links have short-lived, one-time token hashes; do not log/share URLs or include them in screenshots. `/auth/confirm` stores the hash/type in a short-lived HttpOnly cookie and redirects to a clean `/auth/continue` URL. Only its POST consumes the token. The page sends that POST automatically once JavaScript runs, so users need no extra click, and keeps a Continue button as a fallback; signup and recovery share this mechanism. The clean page never serializes the token into HTML or client props. The confirmation page sets no-referrer/no-index metadata. Legacy PKCE links still work through /auth/callback in the original browser, with fixed redirect destinations only; old expired links lead to /auth/error. Use newly generated emails after switching templates.

Reset uses Supabase's verified user session, updates only that account, and requests global sign-out afterwards. Already-issued access tokens can remain valid until their expiry even after refresh tokens are revoked. A sign-out failure is reported rather than silently claiming complete success.

APP_URL is validated as an origin and is never derived from the form's Origin header. HTTPS is required except for localhost. Production must set APP_URL explicitly. The existing 10 public tables and product RLS remain unchanged.

## Automated checks

Run npm run test:auth, npm run check and npm run build. Auth checks cover email/password validation, trusted URL restrictions, fixed redirects, supported confirmation types and safe errors. They do not prove SMTP delivery or an external provider's settings. Browser/local integration verification is recorded in the branch delivery notes.

After building, `npm run test:auth:flow` exercises real Server Actions against Mailpit and the preserved local stack on a temporary production server (port 3015). It covers domain rejection, unconfirmed login, scanner GETs, clean-cookie handoff, confirmation in a new cookie jar, reused links, password recovery, mismatch validation, old/new passwords and usable sessions. Tests refuse to send fixture mail if local Auth uses real SMTP, and remove only their own account/messages. Network/configuration errors are reported as delivery failures rather than success. Each public email action has a stable exported reference, so progressively enhanced HTML form submission works without the bound-action hang found during consolidation.

Sources: [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [Resend SMTP integration](https://resend.com/docs/send-with-supabase-smtp).

Optional browser integration test: with the local stack and app running at localhost:3000, run npm run test:auth:browser. It uses installed Microsoft Edge in headless mode (install a Playwright-supported Edge if absent), exercises the actual UI and Mailpit, and checks resend cooldown plus expired links. It refuses real SMTP before creating fixtures. It creates unique fictional auth/profile fixtures in teamo-local, changes only its own new account confirmation timestamp to simulate expiry, then removes only its own account/messages. Never point this test at a remote service. Its screenshot is written to the operating system temporary directory, not the repository.

Development logging omits Auth confirmation/callback URLs and Server Action arguments. Configure production hosting/access logs to redact auth query strings too; Next.js development logging settings do not control hosting logs.

## Verification recorded 13 November 2026

For the original `349db47` implementation, against the preserved teamo-local database and Mailpit: TypeScript check, production build, Auth unit checks, shared checks and storage checks passed. Its recorded Headless Edge pass covered signup, domain rejection, malformed/expired/superseded/reused links, resend cooldown and delivery, cross-browser confirmation with scanner GET/reload, unconfirmed login rejection, protected pages, password recovery with mismatch validation, old/new password behavior, profile/skills completion, logout, neutral unknown-account reset response and overflow checks at 375/768/1280 px. After consolidation, the Auth unit checks and actual Server Action flow test were rerun, including the clean-cookie handoff and reset flow. The browser script was updated but its full Edge run has not been repeated after consolidation. No external email was sent. Resend DNS/SMTP and actual university Outlook delivery are still pending.

## Merge verification — 17 November 2026

Integrated with `main` after PR #46 while preserving controlled login/signup inputs, password visibility controls, leave guards and the existing 8–64 character signup policy. Reset uses that same shared password policy. Forms also expose their Server Action for submission before JavaScript loads.

TypeScript, production build, Auth/deployment checks, existing input/contact regressions, project rules/edit checks, Explore batching and storage rules passed. The actual Server Action flow and full Headless Edge Auth flow passed on an isolated `teamo-auth-review` stack (API 56321, Mailpit 56324, app 3016). Temporary test copies changed only local stack names/ports and the Supabase status workdir. Browser coverage includes retained signup/login values after server rejection, all confirmation/recovery cases above, updated onboarding comboboxes and all three viewport widths. Orca browser inspection also verified login → forgot-password navigation and the rendered form. The existing Gmail-backed local stack was left unchanged; no external email was sent. Hosted Outlook receipt remains unverified.
