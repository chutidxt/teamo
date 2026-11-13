# University email verification

TEAMO uses Supabase Auth email/password with confirmation enabled. The sender can be a project Gmail account; recipients must still use a KMUTT email and open its inbox in Outlook. This verifies access to the inbox, not current student status or university SSO.

## What this branch implements

- Signup uses a configured `APP_URL`, never a caller-supplied Host/Origin, for email redirects.
- The existing database Auth hook remains the single authority for allowed email domains. No duplicate domain list is added in the UI.
- `/auth/verify` shows the pending address, resend form, provider errors, a 60-second UI cooldown and the correct mailbox link.
- `/auth/callback` accepts the new template's token link as well as existing PKCE code callbacks.
- New token links redirect into a short-lived HttpOnly cookie, then a clean `/auth/confirm-email` page. GET does not consume the token. The explicit POST button verifies it with Supabase and creates a session, including in a different browser from signup.
- Links are single-use and expire according to Supabase settings. Invalid/used links lead to a recovery page. Tokens are never treated as valid merely because their format is accepted.
- Auth pages use no-referrer and noindex headers. Do not log email-link query strings or share confirmation links/screenshots containing them.
- Existing template consumers keep the original ConfirmationURL flow. `email_template_version` in user metadata controls template presentation only; it never grants permissions.
- No public tables, RLS, RPCs, product migrations or real student records are changed.

The explicit confirmation button is intentional. Microsoft email security tools may prefetch links; Supabase warns that direct single-use verification URLs can be consumed by scanners. A GET-only visit to our new flow leaves the account unconfirmed.

## Local trial (no Gmail account required)

Use the repository's existing `teamo-local` stack. Keep other Docker stacks/data intact.

1. Install with `npm ci`.
2. Copy `.env.example` to `.env.local`, set the local publishable key, `APP_URL=http://localhost:3002` and `AUTH_EMAIL_DELIVERY=mailpit`.
3. If `teamo-local` is already running with old config, stop it from this repository with `npm run db:stop`, then run `npm run db:start` so the template/redirect allowlist is loaded. This preserves local data. Do not use `db:reset` or `--all`.
4. Run `npm run dev -- --hostname 127.0.0.1 --port 3002` and open http://localhost:3002/signup.
5. Register a fictional KMUTT address. Login before verification must be denied. Mail stays in Mailpit at http://127.0.0.1:55324; it is not delivered to Outlook.
6. Open only the email generated for that address. Open its link, then click **Confirm email and continue**. Profile setup should appear. Later logins use the same email/password without another email step.
7. Try the same link again: it must show the new-link page. The resend form requests a fresh email; Supabase enforces rate limits even if a caller bypasses the UI countdown.

The stack is shared between local worktrees. Coordinate config changes; keep the SMTP block disabled while other worktrees/tests expect Mailpit. The confirmation template preserves the older signup flow on port 3000. Port 3001 remains the unrelated UI sandbox.

## Enable real Gmail delivery later

The project does not yet have a sender account. External delivery has **not** been tested and remains pending account configuration. Do not mark Outlook delivery verified until a real message arrives and its confirmation succeeds.

1. Create/use a Gmail account controlled by the project. Enable Google 2-Step Verification and create an App Password if that account allows it. Normal account passwords and the retired “less secure apps” option are not supported. Never send credentials in chat or commit them.
2. In this worktree create an ignored `.env.auth` containing `TEAMO_SMTP_USER=<sender Gmail>` and `TEAMO_SMTP_PASS=<App Password>`.
3. Uncomment only the `[auth.email.smtp]` example in `supabase/config.toml` (the section and its seven values). It refers to environment variables, not literal credentials. Leave confirmation enabled.
4. In `.env.local` set `AUTH_EMAIL_DELIVERY=smtp`. This changes the UI mailbox link only; it does not enable SMTP by itself.
5. Stop only `teamo-local` using `npm run db:stop`. Start it with credentials loaded into the CLI process:

```sh
node --env-file=.env.auth node_modules/supabase/dist/supabase.js start
```

6. Restart this worktree's web server. Register an actual address you control under an allowed KMUTT domain, open Outlook and complete confirmation. Check Auth logs/provider delivery errors without copying secrets or links into public reports.

Do not commit the locally enabled SMTP block when everyone else should still default to Mailpit; restore the commented example before opening a PR. Do not run the fixture test against real SMTP. To return to local testing, stop the stack, comment the SMTP example, start normally, set `AUTH_EMAIL_DELIVERY=mailpit` and restart the web server. No reset is needed.

For a hosted Supabase project, configure Custom SMTP, enable Confirm email, set the production Site URL and exact allowed `/auth/callback` URL, and copy `supabase/templates/confirmation.html` into the Confirm Signup template. Set the web app's `APP_URL` to its trusted HTTPS origin and `AUTH_EMAIL_DELIVERY=smtp`. Local TOML does not configure a cloud project. Do not expose Mailpit publicly.

OAuth2 via Google Cloud Console is an alternative sender-authentication method. Supabase's standard Custom SMTP configuration uses username/password credentials; Nodemailer OAuth2 needs a separate Send Email Hook. This branch deliberately uses the existing SMTP transport and adds no mailer dependencies or custom token database. A sender using OAuth2 can be added as a separate delivery task if needed. Gmail is suitable for a small trial; select a transactional mail provider before relying on larger production workloads.

## Checks

```sh
npm run check
npm run build
npm run test:shared
npm run test:storage
npm run test:auth-email
npm run test:applications
```

`test:auth-email` requires Mailpit and a free port 3014. It creates an unconfirmed synthetic signup through the actual Server Action, checks that its email arrives, exercises scanner-safe GETs, confirms in a separate cookie jar, checks the session/login and invalid/reused links, then removes only its own account/mail. It never auto-confirms the tested account or connects to cloud Auth. Keep any manual review accounts separate.

## Sources

- [Supabase email templates and email prefetching](https://supabase.com/docs/guides/auth/auth-email-templates)
- [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
- [Local Auth configuration](https://supabase.com/docs/guides/local-development/cli/config)
- [Resending confirmation emails](https://supabase.com/docs/reference/javascript/auth-resend)
- [Gmail App Passwords](https://support.google.com/accounts/answer/185833)
- [Gmail delivery limitations](https://nodemailer.com/guides/using-gmail)
