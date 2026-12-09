# Teamo hosted demo

Target: `https://teamo.chutidxt.com` on Vercel with a separate Supabase Cloud project. Cloud accounts and application records are separate from `teamo-local`. Deploy repository migrations and reference seed data; do not copy local accounts, student records, passwords or Docker volumes.

## Deployed 14 November 2026

- Public site: `https://teamo.chutidxt.com` (Vercel project `teamo`, team `teamo-4df7`). Production tracks `chutidxt/debug-kmutt-email-login` until the team deliberately changes it after merging.
- Supabase project: `teamo-demo`, ref `yutcqhjqaqdkmumkgsek`, Free/Nano in Seoul (`ap-northeast-2`). At deployment, the initial 8 migrations and reference seed data were applied: 10 public tables with RLS, 50 departments, 10 positions and 14 skills. Apply subsequent repository migrations before deploying features that depend on them.
- Cloudflare has a DNS-only `teamo` CNAME using Vercel's displayed target. Public HTTPS signup/login return 200; anonymous Explore redirects to login.
- Hosted Auth configuration was applied and read back successfully: Gmail SMTP, confirmed email required, KMUTT database hook and scanner-safe confirmation/recovery templates.
- A disposable admin-created account (no email sent) verified unconfirmed/wrong-password denial, real login Server Action, profile and skill writes, authenticated Explore/account reads and real logout. Only that fixture account/profile/skills were removed afterward. The local database was not reset or copied.
- Real hosted signup and receipt/click-through in the owner's KMUTT Outlook mailbox still need confirmation. Configuration and provider acceptance alone do not prove Inbox delivery. R2 image uploads are not configured for this deployment.

## Supabase Cloud

Create a dedicated Teamo demo project (Singapore is a suitable nearby region). Keep its database password private. Authenticate the pinned Supabase CLI, then select that specific project:

```powershell
npx supabase login
npx supabase link --project-ref <cloud-project-ref>
npx supabase db push --linked --include-seed --dry-run
npx supabase db push --linked --include-seed
```

These commands target the selected cloud database. Keep the existing local `db:*` npm scripts unchanged; do not reset either database. All current repository migrations are required, including the 10 public tables, RLS, functions, KMUTT signup hook and Explore view. If the cloud project already contains product tables or migration history from another app, use a fresh project instead of overwriting them.

In a private, git-ignored `.env.deploy` set `SUPABASE_PROJECT_REF` and a `SUPABASE_ACCESS_TOKEN` from your Supabase account. The management token is for the local setup script only; never put it in Vercel or any `NEXT_PUBLIC_*` variable. Keep `GMAIL_USER` and `GMAIL_APP_PASSWORD` in private `.env.smtp`.

The setup credential is scoped to this Supabase project and expires after 7 days. Required fine-grained permissions: Project Settings read-write (the Auth PATCH endpoint requires `project_admin_write`), Database read-write, Migrations read-write, API Keys read, and Auth Config read-write. Renew it through Account → Access Tokens when further administrative setup is needed; the running site uses its own publishable key and does not depend on this token.

```powershell
node scripts/configure-hosted-auth.mjs --plan
node scripts/configure-hosted-auth.mjs --apply
node scripts/configure-hosted-auth.mjs --check
```

`--plan` is offline and prints no credentials. `--apply` first checks the cloud project's 10 public tables have RLS and its signup hook exists, then sets the hosted origin, exact callback URLs, email confirmation, password minimum, KMUTT hook, Gmail SMTP and both scanner-safe templates. Anonymous signup and the Send Email hook are disabled. The hosted email cooldown is 60 seconds. `--check` reads configuration without making changes. Provider bodies and SMTP passwords are never printed. These commands do not prove delivery to Outlook.

The same settings can be entered through Supabase Dashboard: Authentication → URL Configuration, Email/SMTP, Email Templates and Auth Hooks. Use the existing HTML templates in `supabase/templates/`, not the default confirmation link. Set Before User Created to `public.hook_restrict_signup_domain` after applying migrations.

## Vercel

After the consolidated Auth PR is merged, use `main` as the source for future deployments. The existing demo tracks the branch recorded above until its Vercel Production Branch is explicitly updated. Create a Next.js project with Node.js 24, `npm ci` as install command and `npm run build` as build command. Deploy the intended reviewed commit.

Set these Production environment variables before building:

```dotenv
APP_URL=https://teamo.chutidxt.com
NEXT_PUBLIC_SUPABASE_URL=https://<cloud-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<cloud-publishable-key>
```

Use the cloud project's publishable key, never a secret/service-role key. Next.js embeds `NEXT_PUBLIC_*` values at build time, so redeploy after changing them. `.env.local` stays configured for localhost. `.vercelignore` excludes private `.env*` files and local helper/output folders from CLI uploads.

For image uploads, configure the existing server-only `R2_*` settings with the intended hosted bucket and a distinct `R2_ENV=demo`. Until configured, login and pages can work, but image uploads report that storage is not configured. Do not reuse `R2_ENV=local` for hosted image writes/deletes.

## Domain and HTTPS

Add `teamo.chutidxt.com` under the Vercel project's Domains settings. At Cloudflare DNS add only the `teamo` record using the exact CNAME target Vercel displays for this project; do not guess the target. Start with DNS-only while validating. Preserve existing MX, SPF, DKIM and other records used for email. Do not change the domain's nameservers.

Wait for Vercel to show valid configuration and an issued HTTPS certificate. Confirm the production deployment is publicly accessible; platform preview protection must not prevent the professor from reaching the app's own login page. Do not advertise the domain until it resolves and HTTPS works.

## Release checks

1. Check GitHub CI for the exact commit on `main`. In Vercel, check that the Production Branch is `main`.
2. Run a Supabase migration dry run against `teamo-demo` from that commit. Apply pending migrations before assigning the production domain to the new deployment.
3. Check that Vercel shows the intended Git SHA as the current production deployment. For a private repository, make sure the author of the commit on the production branch has deployment access in Vercel. If GitHub reports a blocked deployment, a team member with deployment access can create a deployment for the reviewed SHA from the Vercel dashboard.
4. Check that `/login` and `/signup` load, and that an anonymous visit to `/explore` redirects to login.

### Demo data and functional checks

Use accounts and projects named `[Demo QA]` and keep their credentials private. Provision confirmed synthetic accounts through Supabase Auth administration so the fixture sends no email. Create projects and move applications through the app or its authenticated RPCs.

| Area | Exercise |
| --- | --- |
| Auth and onboarding | Log in, verify protected routes, create a profile and add skills, then log out. Check signup confirmation and password recovery separately with an owned KMUTT mailbox. Check Microsoft sign-in when the hosted provider is enabled. |
| Profile and account | Edit profile, skills and contact settings, then reload to verify persistence. Use a demo account for any account removal test. |
| Home and Explore | Check recommendations, search, category and status filters, open project details and inspect vacancies. |
| Projects and roles | Create and edit a project with several positions. Check open, full, closed, completed and cancelled states, including read-only terminal projects. |
| Applications and teams | Apply as a non-owner, then test pending, accepted and rejected applications with feedback. Check the owner board, team membership, and access restrictions with an unrelated demo account. |
| Images and responsive layout | Upload and replace an image when hosted R2 is configured. Check navigation and forms at mobile and desktop widths. |

Record which cases were exercised on production and which require an external provider or owned mailbox.

## Acceptance check

1. From another device, open `https://teamo.chutidxt.com/signup` and sign up using an owned KMUTT email and a new demo password. Cloud signup is separate from the parked local account.
2. Login before confirmation must fail. Find the newest Gmail-sent message in Outlook Inbox/Junk; its link must point to the hosted domain, not localhost.
3. Open and reload the confirmation link with JavaScript disabled without pressing Continue. Then open the same link in a second browser with JavaScript enabled. It should confirm automatically and lead to onboarding. Complete profile and skills.
4. Log out, log back in, and confirm pages can read cloud data under the existing RLS. Check password recovery and token replay denial.
5. As the project owner, inspect Supabase Dashboard → Authentication → Users for the account and Table Editor → `public.users` for the completed profile. Never share database credentials or a service-role key with the professor.
6. Open the link with the local computer shut down to confirm hosting does not depend on localhost.

The existing `test:auth:flow` and `test:auth:browser` scripts deliberately require local Mailpit. Do not point them at hosted Supabase or send fictional fixture addresses through real SMTP.

References: [Supabase environments](https://supabase.com/docs/guides/deployment/managing-environments), [Auth configuration API](https://supabase.com/docs/reference/api/v1-update-auth-service-config), [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Vercel domains](https://vercel.com/docs/domains/set-up-custom-domain).
